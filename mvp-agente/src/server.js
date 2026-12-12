'use strict';
const http = require('node:http');
const crypto = require('node:crypto');
const { criarAgente } = require('./agente');
const { catalogoWilson } = require('./cardapio-wilson');
const { criarAuth } = require('./auth');
const { paginaLogin, paginaCadastro, paginaPainel } = require('./paginas-auth');
const { criarStripe } = require('./stripe');
const { criarN8n } = require('./n8n');
const { criarPersistencia } = require('./persistencia');
const { criarTenants } = require('./tenants');
const { paginaConfiguracoes } = require('./onboarding');
const { paginaCardapio } = require('./cardapio-publico');
const { paginaInicial, paginaCardapios } = require('./pagina-inicial');
const { criarEvolution, mensagensEvolution } = require('./evolution');

function criarServidor({ agente, stripe, n8n = criarN8n(),
  env = process.env, persistencia, tenants, fetchImpl, agora, evolution } = {}) {
  // WhatsApp por QR Code (Evolution API): só com variáveis configuradas.
  const evolutionSvc = evolution || criarEvolution({ apiUrl: env.EVOLUTION_API_URL,
    apiKey: env.EVOLUTION_API_KEY, fetchImpl, baseUrl: env.PUBLIC_BASE_URL,
    webhookToken: env.EVOLUTION_WEBHOOK_TOKEN });
  // Stripe da PLATAFORMA (assinatura FoodFlow): só do ambiente.
  const stripePlataforma = stripe || criarStripe({ secretKey: env.STRIPE_SECRET_KEY,
    webhookSecret: env.STRIPE_WEBHOOK_SECRET, fetchImpl });
  // DATABASE_URL presente -> Postgres multi-tenant; sem ela -> memória.
  const pers = persistencia || (agente ? null : criarPersistencia({ databaseUrl: env.DATABASE_URL }));
  // Restaurante padrão = Wilson Pizzas Forno a Lenha (cadastrado real).
  const ag = agente || criarAgente({ catalogo: catalogoWilson, persistencia: pers, agora });
  const producao = env.NODE_ENV === 'production';
  const tenantsSvc = tenants || criarTenants({ persistencia: pers, catalogo: ag.catalogoAtual, env });
  const tenantPadrao = ag.catalogoAtual.tenantId;
  const authSvc = criarAuth({ persistencia: pers, tenants: tenantsSvc, agora });
  // Autorização da PLATAFORMA (equipe FoodFlow).
  const autorizadoPlataforma = (req) => {
    const chave = env.API_KEY || env.ADMIN_API_KEY;
    if (!chave) return !producao; // em produção sem API_KEY, rotas sensíveis fechadas
    const a = Buffer.from(String(req.headers['x-api-key'] || ''));
    const b = Buffer.from(chave);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  };
  // Restaurante usa o token PRÓPRIO (header x-tenant-token) OU a sessão de
  // login vinculada ao próprio tenant.
  const tokenSessao = (req) => {
    const bearer = String(req.headers.authorization || '').match(/^Bearer\s+(.+)$/i)?.[1];
    if (bearer) return bearer;
    const cookie = String(req.headers.cookie || '').split(';').map((c) => c.trim())
      .find((c) => c.startsWith('ff_sessao='));
    return cookie ? decodeURIComponent(cookie.slice('ff_sessao='.length)) : null;
  };
  const usuarioReq = (req) => authSvc.usuarioDaSessao(tokenSessao(req));
  const autorizadoTenant = async (req, tenantId) => {
    if (autorizadoPlataforma(req)) return true;
    if (await tenantsSvc.verificarToken(tenantId, req.headers['x-tenant-token'])) return true;
    const u = await usuarioReq(req);
    return Boolean(u && u.papel === 'restaurante' && u.tenantId === tenantId);
  };

  const responder = (res, status, obj) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' });
    res.end(JSON.stringify(obj));
  };
  const responderHtml = (res, html, status = 200) => {
    res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' });
    return res.end(html);
  };
  const cookieSessao = (token, expiraEm) =>
    `ff_sessao=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Expires=${new Date(expiraEm).toUTCString()}${producao ? '; Secure' : ''}`;
  const responderAuth = (res, status, r) => {
    const { token, ...publico } = r;
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer',
      ...(token ? { 'Set-Cookie': cookieSessao(token, r.expiraEm) } : {}) });
    return res.end(JSON.stringify({ ...publico, ...(token ? { token } : {}) }));
  };
  const lerCorpo = (req) => new Promise((resolve, reject) => {
    const chunks = []; let tamanho = 0;
    req.on('data', (c) => { tamanho += c.length;
      if (tamanho > 1_000_000) { reject(Object.assign(new Error('corpo_muito_grande'), { status: 413 })); req.destroy(); }
      else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
  const evento = async (tipo, dados = {}) => {
    const tid = dados.tenant_id || dados.tenantId || tenantPadrao;
    const perfil = await tenantsSvc.obterExistente(tid).catch(() => null);
    return n8n.enviarEvento(tipo, { ...dados, tenant_id: tid, restaurante: perfil?.nome || tid })
      .catch(() => {});
  };

  // Um agente por tenant, com o catálogo DO tenant (persistido no perfil).
  // O restaurante padrão usa o agente padrão.
  const agentes = new Map([[tenantPadrao, ag]]);
  async function agentePara(tenantId) {
    const tid = tenantId || tenantPadrao;
    if (agentes.has(tid)) return { ok: true, agente: agentes.get(tid), tenantId: tid };
    const perfil = await tenantsSvc.obterExistente(tid);
    if (!perfil) return { ok: false, erro: 'tenant_invalido', tenantId: tid };
    const catalogo = await tenantsSvc.obterCatalogo(tid);
    if (!catalogo) return { ok: false, erro: 'catalogo_nao_cadastrado', tenantId: tid,
      aviso: 'Cadastre o cardápio em POST /api/tenant/' + tid + '/catalogo com o token do restaurante.' };
    const novo = criarAgente({ catalogo, persistencia: pers, agora });
    if (pers) await novo.preparar().catch(() => {}); // restaura carrinhos/pedidos do tenant
    agentes.set(tid, novo);
    return { ok: true, agente: novo, tenantId: tid };
  }
  // Localiza o agente dono de um pedido (cache -> persistência por ID).
  async function agenteDoPedido(pedidoId) {
    for (const [tid, a] of agentes) {
      if (a._estado.pedidos.has(pedidoId)) return { ok: true, agente: a, tenantId: tid };
    }
    const pedido = pers?.carregarPedidoPorId
      ? await pers.carregarPedidoPorId(pedidoId).catch(() => null) : null;
    if (!pedido) return { ok: false, erro: 'pedido_nao_encontrado' };
    const r = await agentePara(pedido.tenantId);
    if (!r.ok) return r;
    if (!r.agente._estado.pedidos.has(pedidoId)) r.agente._estado.pedidos.set(pedidoId, pedido);
    return r;
  }

  // Ferramentas do agente expostas via POST /api/pedido/<nome>.
  // tenantId no corpo escolhe o restaurante; sem ele, o padrão (Wilson).
  const comAgente = (fn) => async (b) => {
    const r = await agentePara(b.tenantId);
    return r.ok ? fn(r.agente, b, r.tenantId) : r;
  };
  const ferramentas = {
    'listar-categoria': comAgente((a, b) => a.listar_categoria(b.categoriaId)),
    'buscar-item': comAgente((a, b) => a.buscar_item(b.termo)),
    'adicionar': comAgente((a, b) => a.adicionar_ao_carrinho(b.telefone, b)),
    'remover': comAgente((a, b) => a.remover_item(b.telefone, b.indice)),
    'resumo': comAgente((a, b) => a.resumo_pedido(b.telefone, b.bairro)),
    'calcular-entrega': comAgente((a, b) => a.calcular_entrega(b.bairro)),
    'fechar': comAgente((a, b, tid) => { const r = a.fechar_pedido(b.telefone, b);
      if (r.ok) evento('pedido_criado', { pedidoId: r.pedido.id, tenant_id: tid,
        totalCentavos: r.pedido.totalCentavos, telefone: b.telefone });
      return r; }),
    'gerar-pix': async (b) => { const r = await agenteDoPedido(b.pedidoId);
      return r.ok ? r.agente.gerar_pix(b.pedidoId) : r; },
    'gerar-pagamento': async (b) => {
      const r = await agenteDoPedido(b.pedidoId);
      if (!r.ok) return r;
      const pedido = r.agente._estado.pedidos.get(b.pedidoId);
      if (b.tenantId && b.tenantId !== pedido.tenantId) return { ok: false, erro: 'tenant_nao_corresponde' };
      if (pedido.status !== 'aguardando_pagamento') return { ok: false, erro: 'pedido_nao_aguarda_pagamento', status: pedido.status };
      // Pedido paga na Stripe DO RESTAURANTE (chave do tenant), nunca na plataforma.
      const chaveTenant = await tenantsSvc.segredo(pedido.tenantId, 'stripe');
      if (!chaveTenant) return { ok: true, pagamentoOnline: false, pedidoId: pedido.id,
        erro: 'pagamento_online_nao_configurado',
        aviso: 'Este restaurante ainda nao configurou a Stripe dele: o pedido segue sem pagamento online (combine Pix/na entrega). Configure em /configuracoes/' + pedido.tenantId };
      const stripeTenant = criarStripe({ secretKey: chaveTenant, fetchImpl,
        baseUrl: env.PUBLIC_BASE_URL || 'http://localhost:3000' });
      const sessao = await stripeTenant.criarSessaoPagamento({ pedidoId: pedido.id, tenantId: pedido.tenantId,
        valorCentavos: pedido.totalCentavos, descricao: `Pedido ${pedido.id}` });
      return { ...sessao, pagamentoOnline: sessao.ok, tenantId: pedido.tenantId };
    },
    'avancar-status': async (b) => { const r = await agenteDoPedido(b.pedidoId);
      if (!r.ok) return r;
      const res = r.agente.avancar_status(b.pedidoId, b.status);
      if (res.ok) evento('status_mudou', { pedidoId: b.pedidoId, status: b.status, tenant_id: r.tenantId });
      return res; },
    'chamar-humano': comAgente((a, b, tid) => { const r = a.chamar_humano(b.telefone, b.motivo);
      if (r.ok) evento('handoff_humano', { telefone: b.telefone, tenant_id: tid, motivo: b.motivo || 'cliente_pediu' }); return r; }),
  };

  // Mensagem recebida (Meta ou Evolution/QR): anti-flood, crédito e evento ao agente.
  async function processarMensagensRecebidas(tid, perfil, agenteTenant, novas) {
    const catalogoTenant = await tenantsSvc.obterCatalogo(tid);
    for (const m of novas) {
      const flood = agenteTenant.registrar_mensagem(m.telefone);
      if (flood.bloqueado) { m.creditos = { bloqueado: true, motivo: 'flood' }; continue; }
      const debito = await tenantsSvc.debitarCredito(tid);
      m.creditos = debito.ok ? { fonte: debito.fonte, saldo: debito.saldo }
        : { bloqueado: true, mensagem: debito.mensagem };
      if (debito.ok) evento('mensagem_recebida', { tenant_id: tid, telefone: m.telefone,
        texto: m.texto, system_prompt: tenantsSvc.gerarPrompt(perfil, catalogoTenant) });
    }
  }

  const pedidosPublicos = new Map(); // ip -> [timestamps] anti-spam do cardápio público
  const server = http.createServer(async (req, res) => {
    const requestId = crypto.randomUUID();
    const inicioMs = Date.now();
    res.setHeader('X-Request-Id', requestId);
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    // Log estruturado (JSON) sem query/body/PII; desligável por ambiente.
    res.on('finish', () => {
      if (env.FOODFLOW_LOG_REQUESTS === '0' || (!producao && env.FOODFLOW_LOG_REQUESTS !== '1')) return;
      console.log(JSON.stringify({ nivel: 'info', evento: 'http', requestId,
        metodo: req.method, caminho: String(req.url || '').split('?')[0],
        status: res.statusCode, duracaoMs: Date.now() - inicioMs }));
    });
    try {
      const url = new URL(req.url, 'http://localhost');
      const caminho = url.pathname;

      if (req.method === 'GET' && (caminho === '/' || caminho === '/inicio')) {
        const restaurantes = await tenantsSvc.listarPublicos().catch(() => []);
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=60', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' });
        return res.end(paginaInicial(restaurantes));
      }
      // Marketplace: todos os restaurantes cadastrados (Wilson é um deles).
      if (req.method === 'GET' && (caminho === '/cardapios' || caminho === '/restaurantes')) {
        const restaurantes = await tenantsSvc.listarPublicos().catch(() => []);
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=60', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' });
        return res.end(paginaCardapios(restaurantes));
      }
      if (req.method === 'GET' && caminho === '/api/cardapios') {
        return responder(res, 200, { ok: true, restaurantes: await tenantsSvc.listarPublicos().catch(() => []) });
      }
      if (req.method === 'GET' && caminho === '/health') {
        return responder(res, 200, { ok: true, servico: 'foodflow-mvp-agente',
          stripe: stripePlataforma.modo, n8n: n8n.modo, persistencia: ag.persistenciaModo || 'memoria', ambiente: producao ? 'production' : 'development' });
      }
      // Cadastro de restaurante novo (equipe/plataforma): devolve token UMA vez.
      if (req.method === 'POST' && caminho === '/api/restaurantes') {
        if (!autorizadoPlataforma(req)) return responder(res, 401, { ok: false, erro: 'api_key_invalida_ou_nao_configurada' });
        const corpo = JSON.parse((await lerCorpo(req)) || '{}');
        const r = await tenantsSvc.cadastrar(corpo);
        if (!r.ok) return responder(res, r.erro === 'tenant_ja_existe' ? 409 : 422, r);
        return responder(res, 201, { ...r, configuracoesUrl: `/configuracoes/${r.tenantId}` });
      }
      // Verificação do webhook WhatsApp (Meta)
      if (req.method === 'GET' && caminho === '/webhooks/whatsapp') {
        const ok = url.searchParams.get('hub.mode') === 'subscribe'
          && env.WHATSAPP_VERIFY_TOKEN
          && url.searchParams.get('hub.verify_token') === env.WHATSAPP_VERIFY_TOKEN;
        if (!ok) return responder(res, 403, { ok: false, erro: 'verificacao_falhou' });
        res.writeHead(200, { 'Content-Type': 'text/plain' });
        return res.end(url.searchParams.get('hub.challenge') || '');
      }
      if (req.method === 'POST' && caminho === '/webhooks/whatsapp') {
        const rawWa = await lerCorpo(req);
        if (env.WHATSAPP_APP_SECRET) {
          const esperado = 'sha256=' + crypto.createHmac('sha256', env.WHATSAPP_APP_SECRET).update(rawWa).digest('hex');
          const recebido = String(req.headers['x-hub-signature-256'] || '');
          const a = Buffer.from(recebido); const b = Buffer.from(esperado);
          if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
            return responder(res, 401, { ok: false, erro: 'assinatura_invalida' });
          }
        }
        const corpo = JSON.parse(rawWa || '{}');
        // Tenant: ?tenant_id= explícito, senão phone_number_id da Meta, senão o padrão.
        let perfil = null;
        const explicito = url.searchParams.get('tenant_id') || corpo.tenantId;
        if (explicito) perfil = await tenantsSvc.obterExistente(explicito);
        if (!perfil && !explicito) {
          const phoneId = corpo.entry?.[0]?.changes?.[0]?.value?.metadata?.phone_number_id;
          if (phoneId) perfil = await tenantsSvc.buscarPorWhatsapp(phoneId);
        }
        if (explicito && !perfil) return responder(res, 404, { ok: false, erro: 'tenant_invalido' });
        const tid = perfil?.tenantId || tenantPadrao;
        perfil = perfil || await tenantsSvc.obterExistente(tid);
        const rAgente = await agentePara(tid);
        const agenteTenant = rAgente.ok ? rAgente.agente : ag;
        const r = agenteTenant.processar_webhook_meta(corpo);
        await processarMensagensRecebidas(tid, perfil, agenteTenant, r.novas);
        return responder(res, 200, { ...r, tenant_id: tid, restaurante: perfil?.nome });
      }
      // Webhook da Evolution API (WhatsApp conectado por QR Code do restaurante).
      const evolutionHook = caminho.match(/^\/webhooks\/evolution\/([a-z0-9-_]+)$/);
      if (req.method === 'POST' && evolutionHook) {
        if (env.EVOLUTION_WEBHOOK_TOKEN
          && req.headers['x-foodflow-webhook-token'] !== env.EVOLUTION_WEBHOOK_TOKEN) {
          return responder(res, 401, { ok: false, erro: 'webhook_token_invalido' });
        }
        const tid = evolutionHook[1];
        const perfil = await tenantsSvc.obterExistente(tid);
        if (!perfil) return responder(res, 404, { ok: false, erro: 'tenant_invalido' });
        const corpo = JSON.parse((await lerCorpo(req)) || '{}');
        const rAgente = await agentePara(tid);
        const agenteTenant = rAgente.ok ? rAgente.agente : ag;
        const novas = []; let duplicadas = 0;
        for (const m of mensagensEvolution(corpo)) {
          const r = agenteTenant.processar_mensagem_externa(m);
          novas.push(...r.novas); duplicadas += r.duplicadas;
        }
        await processarMensagensRecebidas(tid, perfil, agenteTenant, novas);
        return responder(res, 200, { ok: true, novas, duplicadas, tenant_id: tid, restaurante: perfil.nome });
      }
      if (req.method === 'POST' && caminho === '/webhooks/stripe') {
        const raw = await lerCorpo(req);
        let eventoStripe = {};
        try { eventoStripe = JSON.parse(raw || '{}'); } catch { return responder(res, 400, { ok: false, erro: 'json_invalido' }); }
        const meta = eventoStripe.data?.object?.metadata || {};
        // Assinatura valida com segredo da plataforma OU do restaurante do evento.
        let verificado = stripePlataforma.verificarAssinatura(raw, req.headers['stripe-signature']).ok;
        if (!verificado && meta.tenantId) {
          const segredoTenant = await tenantsSvc.segredo(meta.tenantId, 'stripeWebhook');
          if (segredoTenant) verificado = criarStripe({ secretKey: '', webhookSecret: segredoTenant })
            .verificarAssinatura(raw, req.headers['stripe-signature']).ok;
        }
        if (!verificado) {
          if (!stripePlataforma.temWebhookSecret && producao && !meta.tenantId) {
            return responder(res, 503, { ok: false, erro: 'webhook_secret_nao_configurado' });
          }
          if (!producao && !stripePlataforma.temWebhookSecret && !meta.tenantId) {
            return responder(res, 200, { ok: true, mock: true, aviso: 'sem segredo de webhook: evento ignorado' });
          }
          return responder(res, 400, { ok: false, erro: 'assinatura_invalida' });
        }
        if (meta.tipo === 'assinatura') {
          evento('assinatura_paga', { tenant_id: meta.tenantId });
          return responder(res, 200, { ok: true, assinatura: meta.tenantId || null });
        }
        const pedidoId = stripePlataforma.pedidoPagoDoEvento(eventoStripe);
        if (!pedidoId) return responder(res, 200, { ok: true, ignorado: eventoStripe.type || null });
        const rAgente = await agenteDoPedido(pedidoId);
        if (!rAgente.ok) return responder(res, 409, rAgente);
        const r = rAgente.agente.confirmar_pagamento(pedidoId); // aguardando_pagamento -> aceito
        if (r.ok) evento('pagamento_confirmado', { pedidoId, tenant_id: meta.tenantId || rAgente.tenantId });
        return responder(res, r.ok ? 200 : 409, r);
      }
      const statusMatch = caminho.match(/^\/api\/status\/(.+)$/);
      if (req.method === 'GET' && statusMatch) {
        const pedidoId = decodeURIComponent(statusMatch[1]);
        const rAgente = await agenteDoPedido(pedidoId);
        if (!rAgente.ok) return responder(res, 404, { ok: false, erro: 'pedido_nao_encontrado' });
        const r = rAgente.agente.consultar_status(pedidoId);
        return responder(res, r.ok ? 200 : 404, r);
      }
      const ferramentaMatch = caminho.match(/^\/api\/pedido\/([a-z-]+)$/);
      if (req.method === 'POST' && ferramentaMatch) {
        const fn = ferramentas[ferramentaMatch[1]];
        if (!fn) return responder(res, 404, { ok: false, erro: 'ferramenta_desconhecida' });
        const corpo = JSON.parse((await lerCorpo(req)) || '{}');
        // Plataforma (x-api-key) ou token do próprio restaurante do pedido.
        if (env.API_KEY && !(await autorizadoTenant(req, corpo.tenantId || tenantPadrao))) {
          return responder(res, 401, { ok: false, erro: 'api_key_invalida' });
        }
        const r = await fn(corpo);
        return responder(res, r && r.ok === false ? 422 : 200, r);
      }
      const cardapioPagina = caminho.match(/^\/cardapio\/([a-z0-9-_]+)$/);
      if (req.method === 'GET' && cardapioPagina) {
        const perfil = await tenantsSvc.obterExistente(cardapioPagina[1]);
        const catalogo = perfil && await tenantsSvc.obterCatalogo(cardapioPagina[1]);
        if (!perfil || !catalogo) return responder(res, 404, { ok: false, erro: 'cardapio_nao_encontrado' });
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=30', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' });
        return res.end(paginaCardapio(perfil, catalogo));
      }
      const pedidoPublico = caminho.match(/^\/api\/cardapio\/([a-z0-9-_]+)\/pedido$/);
      if (req.method === 'POST' && pedidoPublico) {
        const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket.remoteAddress || '?';
        const agoraMs = Date.now();
        const janela = (pedidosPublicos.get(ip) || []).filter((t) => agoraMs - t < 600_000);
        if (janela.length >= 10) return responder(res, 429, { ok: false, erro: 'muitos_pedidos_tente_mais_tarde' });
        janela.push(agoraMs); pedidosPublicos.set(ip, janela);
        const corpo = JSON.parse((await lerCorpo(req)) || '{}');
        const telefone = String(corpo.telefone || '').replace(/\D/g, '');
        if (telefone.length < 10 || telefone.length > 13 || !Array.isArray(corpo.itens)
          || !corpo.itens.length || corpo.itens.length > 50
          || String(corpo.endereco || '').length > 300) {
          return responder(res, 422, { ok: false, erro: 'dados_do_pedido_invalidos' });
        }
        corpo.telefone = telefone;
        const rAgente = await agentePara(pedidoPublico[1]);
        if (!rAgente.ok) return responder(res, 404, rAgente);
        rAgente.agente.limpar_carrinho(telefone); // checkout público nunca herda carrinho antigo
        for (const item of corpo.itens) {
          const add = rAgente.agente.adicionar_ao_carrinho(telefone, item);
          if (!add.ok) { rAgente.agente.limpar_carrinho(telefone); return responder(res, 422, add); }
        }
        const cliente = await usuarioReq(req).catch(() => null);
        const r = rAgente.agente.fechar_pedido(telefone, { ...corpo, taxaAConfirmar: true,
          usuarioId: cliente?.papel === 'consumidor' ? cliente.id : null,
          nomeCliente: corpo.nome || (cliente?.papel === 'consumidor' ? cliente.nome : null) });
        if (r.ok) evento('pedido_criado', { pedidoId: r.pedido.id, tenant_id: pedidoPublico[1],
          totalCentavos: r.pedido.totalCentavos, telefone: corpo.telefone });
        return responder(res, r.ok ? 201 : 422, r);
      }
      const configPagina = caminho.match(/^\/configuracoes\/([a-z0-9-_]+)$/);
      if (req.method === 'GET' && configPagina) {
        // Não cria tenant para qualquer um: só restaurante já cadastrado.
        const perfil = await tenantsSvc.obterExistente(configPagina[1]);
        if (!perfil) return responder(res, 404, { ok: false, erro: 'tenant_invalido' });
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=30', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' });
        return res.end(paginaConfiguracoes(tenantsSvc.visaoPublica(perfil),
          { evolutionConfigurada: evolutionSvc.configurado })); // sem créditos
      }
      const itemMatch = caminho.match(/^\/api\/tenant\/([a-z0-9-_]+)\/catalogo\/itens(?:\/([a-z0-9-_]+))?$/);
      if (itemMatch && ['POST','PUT','DELETE'].includes(req.method)) {
        const [, tid, itemId] = itemMatch;
        if (!(await tenantsSvc.obterExistente(tid))) return responder(res, 404, { ok: false, erro: 'tenant_invalido' });
        if (!(await autorizadoTenant(req, tid))) return responder(res, 401, { ok: false, erro: 'token_invalido' });
        const corpoItem = req.method === 'DELETE' ? null : JSON.parse((await lerCorpo(req)) || '{}');
        const r = req.method === 'DELETE'
          ? await tenantsSvc.removerItem(tid, itemId)
          : await tenantsSvc.adicionarItem(tid, itemId ? { ...corpoItem, id: itemId } : corpoItem);
        if (r.ok && agentes.has(tid)) agentes.get(tid).atualizarCatalogo(r.catalogo);
        return responder(res, r.ok ? 200 : 422, r);
      }
      // WhatsApp por QR Code do restaurante (token do tenant ou plataforma).
      const qrMatch = caminho.match(/^\/api\/tenant\/([a-z0-9-_]+)\/whatsapp-qr\/(status|conectar)$/);
      if (qrMatch && (req.method === 'GET' || req.method === 'POST')) {
        const [, tid, acao] = qrMatch;
        if (!(await tenantsSvc.obterExistente(tid))) return responder(res, 404, { ok: false, erro: 'tenant_invalido' });
        if (!(await autorizadoTenant(req, tid))) return responder(res, 401, { ok: false, erro: 'token_invalido' });
        const r = acao === 'status' ? await evolutionSvc.estado(tid) : await evolutionSvc.conectar(tid);
        return responder(res, 200, r); // pendente de configuração também é 200 com aviso claro
      }
      const importarMatch = caminho.match(/^\/api\/tenant\/([a-z0-9-_]+)\/catalogo\/importar$/);
      if (importarMatch && req.method === 'POST') {
        const tid = importarMatch[1];
        if (!(await tenantsSvc.obterExistente(tid))) return responder(res, 404, { ok: false, erro: 'tenant_invalido' });
        if (!(await autorizadoTenant(req, tid))) return responder(res, 401, { ok: false, erro: 'token_invalido' });
        const r = await tenantsSvc.importarCatalogo(tid, JSON.parse((await lerCorpo(req)) || '{}'));
        if (r.ok && agentes.has(tid)) agentes.get(tid).atualizarCatalogo(r.catalogo);
        return responder(res, r.ok ? 200 : 422, r);
      }
      const tenantMatch = caminho.match(/^\/api\/tenant\/([a-z0-9-_]+)\/(configuracoes|prompt|creditos|creditos\/recarregar|creditos\/debitar|catalogo|token\/rotacionar)$/);
      if (tenantMatch) {
        const [, tid, acao] = tenantMatch;
        const perfil = await tenantsSvc.obterExistente(tid);
        if (!perfil) return responder(res, 404, { ok: false, erro: 'tenant_invalido' });
        // Recarga/débito de créditos: só plataforma. O resto: plataforma OU token do restaurante.
        const soPlataforma = acao.startsWith('creditos/');
        const autorizado = soPlataforma ? autorizadoPlataforma(req) : await autorizadoTenant(req, tid);
        if (!autorizado) return responder(res, 401, { ok: false, erro: 'token_invalido_ou_nao_configurado' });
        if (req.method === 'GET' && acao === 'configuracoes') return responder(res, 200, { ok: true, configuracao: tenantsSvc.visaoPublica(perfil, { incluirCreditos: true }) });
        if (req.method === 'GET' && acao === 'prompt') return responder(res, 200, { ok: true, tenant_id: tid,
          restaurante: perfil.nome, system_prompt: tenantsSvc.gerarPrompt(perfil, await tenantsSvc.obterCatalogo(tid)) });
        if (req.method === 'GET' && acao === 'catalogo') {
          const catalogo = await tenantsSvc.obterCatalogo(tid);
          return catalogo ? responder(res, 200, { ok: true, catalogo })
            : responder(res, 404, { ok: false, erro: 'catalogo_nao_cadastrado' });
        }
        if (req.method === 'GET' && acao === 'creditos') return responder(res, 200, { ok: true, tenant_id: tid,
          saldo: perfil.creditos, custoPorMensagem: perfil.custoPorMensagem,
          fonte: perfil.segredos.openai ? 'chave_openai_propria' : 'creditos_foodflow' });
        if (req.method === 'POST') {
          const corpo = JSON.parse((await lerCorpo(req)) || '{}');
          const r = acao === 'configuracoes' ? await tenantsSvc.atualizarConfiguracao(tid, corpo)
            : acao === 'catalogo' ? await tenantsSvc.salvarCatalogo(tid, corpo)
            : acao === 'token/rotacionar' ? await tenantsSvc.rotacionarToken(tid)
            : acao === 'creditos/recarregar' ? await tenantsSvc.recarregarCreditos(tid, corpo)
            : await tenantsSvc.debitarCredito(tid, corpo);
          if (r.ok && acao === 'catalogo' && agentes.has(tid)) agentes.get(tid).atualizarCatalogo(r.catalogo);
          return responder(res, r.ok ? 200 : 422, r);
        }
        return responder(res, 405, { ok: false, erro: 'metodo_nao_permitido' });
      }
      // ---- Acesso: restaurante, entregador e consumidor ----
      // Termo canônico é ENTREGADOR; URLs antigas com "motoboy" redirecionam.
      const legadoEntregador = caminho.match(/^\/(login|cadastro|painel)\/motoboy$/);
      if (req.method === 'GET' && legadoEntregador) {
        res.writeHead(301, { Location: `/${legadoEntregador[1]}/entregador` }); return res.end();
      }
      const paginaAcesso = caminho.match(/^\/(login|cadastro)(?:\/(restaurante|entregador|consumidor))?$/);
      if (req.method === 'GET' && paginaAcesso) {
        const papel = paginaAcesso[2] || 'consumidor';
        return responderHtml(res, paginaAcesso[1] === 'login' ? paginaLogin(papel) : paginaCadastro(papel));
      }
      const paginaPainelMatch = caminho.match(/^\/painel\/(restaurante|entregador|consumidor)$/);
      if (req.method === 'GET' && paginaPainelMatch) {
        return responderHtml(res, paginaPainel(paginaPainelMatch[1]));
      }
      // Endereços do FoodFlow antigo apontando para os fluxos atuais.
      const legado = { '/register': '/cadastro/consumidor', '/register-restaurant': '/cadastro/restaurante',
        '/register-driver': '/cadastro/entregador', '/restaurant/dashboard': '/painel/restaurante',
        '/driver/dashboard': '/painel/entregador', '/delivery': '/painel/entregador',
        '/customer/orders': '/painel/consumidor', '/meus-pedidos': '/painel/consumidor' };
      if (req.method === 'GET' && legado[caminho]) {
        res.writeHead(302, { Location: legado[caminho] }); return res.end();
      }
      const cadastroMatch = caminho.match(/^\/api\/auth\/cadastro\/(restaurante|entregador|motoboy|consumidor)$/);
      if (req.method === 'POST' && cadastroMatch) {
        const corpo = JSON.parse((await lerCorpo(req)) || '{}');
        const r = await authSvc.cadastrar(cadastroMatch[1], corpo);
        if (!r.ok) return responder(res, r.erro === 'email_ja_cadastrado' ? 409
          : r.erro === 'vinculo_nao_autorizado' ? 403 : 422, r);
        return responderAuth(res, 201, r);
      }
      // Compatibilidade com o contrato antigo: POST /api/auth/register {papel|role,...}
      if (req.method === 'POST' && (caminho === '/api/auth/register' || caminho === '/api/auth/register-driver')) {
        const corpo = JSON.parse((await lerCorpo(req)) || '{}');
        const papel = caminho.endsWith('register-driver') ? 'entregador'
          : { customer: 'consumidor', consumidor: 'consumidor', driver: 'entregador', motoboy: 'entregador', entregador: 'entregador',
              restaurant_owner: 'restaurante', restaurante: 'restaurante' }[corpo.papel || corpo.role] || 'consumidor';
        const r = await authSvc.cadastrar(papel, { ...corpo, nome: corpo.nome || corpo.name || corpo.fullName,
          senha: corpo.senha || corpo.password, telefone: corpo.telefone || corpo.phone });
        if (!r.ok) return responder(res, r.erro === 'email_ja_cadastrado' ? 409 : 422, r);
        return responderAuth(res, 201, r);
      }
      if (req.method === 'POST' && caminho === '/api/auth/login') {
        const corpo = JSON.parse((await lerCorpo(req)) || '{}');
        const papel = { customer: 'consumidor', driver: 'entregador', motoboy: 'entregador', restaurant_owner: 'restaurante' }[corpo.papel || corpo.role]
          || corpo.papel || undefined;
        const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket.remoteAddress || '?';
        const r = await authSvc.login({ email: corpo.email, senha: corpo.senha || corpo.password, papel }, ip);
        if (!r.ok) return responder(res, r.erro === 'muitas_tentativas' ? 429 : 401, r);
        return responderAuth(res, 200, r);
      }
      if (req.method === 'POST' && caminho === '/api/auth/logout') {
        await authSvc.logout(tokenSessao(req));
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
          'Set-Cookie': `ff_sessao=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${producao ? '; Secure' : ''}` });
        return res.end(JSON.stringify({ ok: true }));
      }
      if (req.method === 'GET' && (caminho === '/api/auth/me' || caminho === '/api/auth/eu')) {
        const u = await usuarioReq(req);
        return u ? responder(res, 200, { ok: true, usuario: u })
          : responder(res, 401, { ok: false, erro: 'nao_autenticado' });
      }
      // ---- Painéis ----
      const nomeRestauranteDe = async (tid) => (await tenantsSvc.obterExistente(tid).catch(() => null))?.nome || tid;
      const todosPedidos = async () => {
        const mapa = new Map();
        for (const a of agentes.values()) for (const p of a._estado.pedidos.values()) mapa.set(p.id, p);
        if (pers?.listarPedidos) {
          for (const p of await pers.listarPedidos().catch(() => [])) if (!mapa.has(p.id)) mapa.set(p.id, p);
        }
        return [...mapa.values()].sort((a, b) => String(b.criadoEm).localeCompare(String(a.criadoEm)));
      };
      const comNomeRestaurante = async (pedidos) => {
        const nomes = {};
        for (const p of pedidos) nomes[p.tenantId] ??= await nomeRestauranteDe(p.tenantId);
        return pedidos.map((p) => ({ ...p, entregadorId: p.entregadorId || p.motoboyId || null,
          entregadorNome: p.entregadorNome || p.motoboyNome || null, nomeRestaurante: nomes[p.tenantId] }));
      };
      const painelMatch = caminho.match(/^\/api\/painel\/(restaurante|entregador|motoboy|consumidor)$/);
      if (req.method === 'GET' && painelMatch) {
        const papel = painelMatch[1] === 'motoboy' ? 'entregador' : painelMatch[1];
        const u = await usuarioReq(req);
        if (!u) return responder(res, 401, { ok: false, erro: 'nao_autenticado' });
        if (u.papel !== papel) return responder(res, 403, { ok: false, erro: 'papel_nao_autorizado' });
        const brlPainel = (c) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
        if (papel === 'restaurante') {
          const rAgente = await agentePara(u.tenantId);
          const pedidos = rAgente.ok
            ? [...rAgente.agente._estado.pedidos.values()]
                .sort((a, b) => String(b.criadoEm).localeCompare(String(a.criadoEm))) : [];
          const hoje = new Date().toISOString().slice(0, 10);
          const deHoje = pedidos.filter((p) => String(p.criadoEm).startsWith(hoje) && p.status !== 'cancelado');
          return responder(res, 200, { ok: true, usuario: u,
            pedidos: await comNomeRestaurante(pedidos),
            entregadores: await authSvc.entregadoresDoTenant(u.tenantId),
            motoboys: await authSvc.entregadoresDoTenant(u.tenantId), // alias legado
            stats: [
              { rotulo: 'Pedidos hoje', valor: String(deHoje.length) },
              { rotulo: 'Em andamento', valor: String(pedidos.filter((p) => !['entregue', 'cancelado'].includes(p.status)).length) },
              { rotulo: 'Faturamento de hoje', valor: brlPainel(deHoje.reduce((s, p) => s + p.totalCentavos, 0)) },
            ] });
        }
        if (papel === 'entregador') {
          const pedidos = (await todosPedidos()).filter((p) => (p.entregadorId || p.motoboyId) === u.id);
          const hoje = new Date().toISOString().slice(0, 10);
          return responder(res, 200, { ok: true, usuario: u,
            pedidos: await comNomeRestaurante(pedidos),
            stats: [
              { rotulo: 'Entregas atribuídas', valor: String(pedidos.filter((p) => p.status !== 'entregue').length) },
              { rotulo: 'Entregues hoje', valor: String(pedidos.filter((p) => p.status === 'entregue' && String(p.criadoEm).startsWith(hoje)).length) },
              { rotulo: 'Total de entregas', valor: String(pedidos.filter((p) => p.status === 'entregue').length) },
            ] });
        }
        const pedidos = (await todosPedidos()).filter((p) => p.usuarioId === u.id
          || (u.telefone && p.telefone === u.telefone));
        return responder(res, 200, { ok: true, usuario: u,
          pedidos: await comNomeRestaurante(pedidos),
          stats: [
            { rotulo: 'Meus pedidos', valor: String(pedidos.length) },
            { rotulo: 'Em andamento', valor: String(pedidos.filter((p) => !['entregue', 'cancelado'].includes(p.status)).length) },
            { rotulo: 'Entregues', valor: String(pedidos.filter((p) => p.status === 'entregue').length) },
          ] });
      }
      const acaoRestaurante = caminho.match(/^\/api\/painel\/restaurante\/pedidos\/([^/]+)\/(status|atribuir-entregador|atribuir-motoboy)$/);
      if (req.method === 'POST' && acaoRestaurante) {
        const u = await usuarioReq(req);
        if (!u || u.papel !== 'restaurante') return responder(res, 401, { ok: false, erro: 'nao_autenticado' });
        const pedidoId = decodeURIComponent(acaoRestaurante[1]);
        const rAgente = await agenteDoPedido(pedidoId);
        if (!rAgente.ok) return responder(res, 404, { ok: false, erro: 'pedido_nao_encontrado' });
        if (rAgente.tenantId !== u.tenantId) return responder(res, 403, { ok: false, erro: 'pedido_de_outro_restaurante' });
        const corpo = JSON.parse((await lerCorpo(req)) || '{}');
        if (acaoRestaurante[2] === 'status') {
          const r = rAgente.agente.avancar_status(pedidoId, corpo.status);
          if (r.ok) evento('status_mudou', { pedidoId, status: corpo.status, tenant_id: rAgente.tenantId });
          return responder(res, r.ok ? 200 : 422, r);
        }
        const entregador = await authSvc.entregadorPorId(corpo.entregadorId || corpo.motoboyId);
        if (!entregador) return responder(res, 422, { ok: false, erro: 'entregador_nao_encontrado' });
        if (entregador.tenantId && entregador.tenantId !== u.tenantId) {
          return responder(res, 403, { ok: false, erro: 'entregador_de_outro_restaurante' });
        }
        const r = rAgente.agente.atribuir_entregador(pedidoId, entregador);
        if (r.ok) evento('entregador_atribuido', { pedidoId, entregadorId: entregador.id, tenant_id: rAgente.tenantId });
        return responder(res, r.ok ? 200 : 422, r);
      }
      const acaoEntregador = caminho.match(/^\/api\/painel\/(?:entregador|motoboy)\/pedidos\/([^/]+)\/(sair|entregue)$/);
      if (req.method === 'POST' && acaoEntregador) {
        const u = await usuarioReq(req);
        if (!u || u.papel !== 'entregador') return responder(res, 401, { ok: false, erro: 'nao_autenticado' });
        const pedidoId = decodeURIComponent(acaoEntregador[1]);
        const rAgente = await agenteDoPedido(pedidoId);
        if (!rAgente.ok) return responder(res, 404, { ok: false, erro: 'pedido_nao_encontrado' });
        const pedido = rAgente.agente._estado.pedidos.get(pedidoId);
        if ((pedido.entregadorId || pedido.motoboyId) !== u.id) return responder(res, 403, { ok: false, erro: 'entrega_nao_atribuida_a_voce' });
        const novoStatus = acaoEntregador[2] === 'sair' ? 'saiu_entrega' : 'entregue';
        const r = rAgente.agente.avancar_status(pedidoId, novoStatus);
        if (r.ok) evento('status_mudou', { pedidoId, status: novoStatus, tenant_id: rAgente.tenantId });
        return responder(res, r.ok ? 200 : 422, r);
      }
      if (req.method === 'POST' && caminho === '/api/assinatura/checkout') {
        if (!autorizadoPlataforma(req)) return responder(res, 401, { ok: false, erro: 'api_key_invalida_ou_nao_configurada' });
        const corpo = JSON.parse((await lerCorpo(req)) || '{}');
        if (!corpo.tenantId || !(await tenantsSvc.obterExistente(corpo.tenantId))) return responder(res, 422, { ok: false, erro: 'tenant_invalido' });
        const r = await stripePlataforma.criarSessaoAssinatura({ tenantId: corpo.tenantId,
          valorCentavos: corpo.valorCentavos });
        return responder(res, r.ok ? 200 : 422, r);
      }
      return responder(res, 404, { ok: false, erro: 'rota_nao_encontrada' });
    } catch (e) {
      return responder(res, e.status || 400, { ok: false, erro: e.status === 413 ? 'corpo_muito_grande' : 'requisicao_invalida', ...(producao ? {} : { detalhe: e.message }) });
    }
  });
  return { server, agente: ag, persistencia: pers, tenants: tenantsSvc, agentes, evolution: evolutionSvc, auth: authSvc };
}

if (require.main === module) {
  const porta = Number(process.env.PORT || 3000);
  const { server, agente } = criarServidor();
  // Carrega estado persistido antes de aceitar tráfego; se o banco falhar,
  // sobe mesmo assim em memória (health mostra o modo) em vez de cair.
  agente.preparar()
    .then((r) => console.log(`persistencia: ${JSON.stringify(r)}`))
    .catch((e) => { agente.marcarPersistenciaIndisponivel(); console.error('persistencia indisponivel, seguindo em memoria:', e.message); })
    .finally(() => server.listen(porta, () => console.log(`foodflow-mvp-agente ouvindo na porta ${porta}`)));
}
module.exports = { criarServidor };
