'use strict';
const http = require('node:http');
const { criarAgente } = require('./agente');
const { catalogoExemplo } = require('./catalogo');
const { criarStripe } = require('./stripe');
const { criarN8n } = require('./n8n');
const { criarPersistencia } = require('./persistencia');
const { criarTenants } = require('./tenants');
const { paginaConfiguracoes } = require('./onboarding');

function criarServidor({ agente, stripe, n8n = criarN8n(),
  env = process.env, persistencia, tenants, fetchImpl } = {}) {
  // Stripe da PLATAFORMA (assinatura FoodFlow): só do ambiente.
  const stripePlataforma = stripe || criarStripe({ secretKey: env.STRIPE_SECRET_KEY,
    webhookSecret: env.STRIPE_WEBHOOK_SECRET, fetchImpl });
  // DATABASE_URL presente -> Postgres multi-tenant; sem ela -> memória.
  const pers = persistencia || (agente ? null : criarPersistencia({ databaseUrl: env.DATABASE_URL }));
  const ag = agente || criarAgente({ catalogo: catalogoExemplo, persistencia: pers });
  const producao = env.NODE_ENV === 'production';
  const tenantsSvc = tenants || criarTenants({ persistencia: pers, catalogo: catalogoExemplo, env });
  const tenantAtual = catalogoExemplo.tenantId;
  const autorizado = (req) => {
    const chave = env.API_KEY || env.ADMIN_API_KEY;
    if (!chave) return !producao; // em produção sem API_KEY, rotas sensíveis fechadas
    return req.headers['x-api-key'] === chave;
  };

  const responder = (res, status, obj) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(obj));
  };
  const lerCorpo = (req) => new Promise((resolve, reject) => {
    const chunks = []; let tamanho = 0;
    req.on('data', (c) => { tamanho += c.length; if (tamanho > 1_000_000) reject(new Error('corpo_muito_grande')); else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
  const evento = async (tipo, dados = {}) => {
    const tid = dados.tenant_id || dados.tenantId || tenantAtual;
    const perfil = await tenantsSvc.obter(tid).catch(() => null);
    return n8n.enviarEvento(tipo, { ...dados, tenant_id: tid, restaurante: perfil?.nome || tid })
      .catch(() => {});
  };

  // Ferramentas do agente expostas via POST /api/pedido/<nome>
  const ferramentas = {
    'listar-categoria': (b) => ag.listar_categoria(b.categoriaId),
    'buscar-item': (b) => ag.buscar_item(b.termo),
    'adicionar': (b) => ag.adicionar_ao_carrinho(b.telefone, b),
    'remover': (b) => ag.remover_item(b.telefone, b.indice),
    'resumo': (b) => ag.resumo_pedido(b.telefone, b.bairro),
    'calcular-entrega': (b) => ag.calcular_entrega(b.bairro),
    'fechar': (b) => { const r = ag.fechar_pedido(b.telefone, b);
      if (r.ok) evento('pedido_criado', { pedidoId: r.pedido.id, totalCentavos: r.pedido.totalCentavos, telefone: b.telefone });
      return r; },
    'gerar-pix': (b) => ag.gerar_pix(b.pedidoId),
    'gerar-pagamento': async (b) => {
      const pedido = ag._estado.pedidos.get(b.pedidoId);
      if (!pedido) return { ok: false, erro: 'pedido_nao_encontrado' };
      if (b.tenantId && b.tenantId !== pedido.tenantId) return { ok: false, erro: 'tenant_nao_corresponde' };
      if (pedido.status !== 'aguardando_pagamento') return { ok: false, erro: 'pedido_nao_aguarda_pagamento', status: pedido.status };
      // Pedido paga na Stripe DO RESTAURANTE (chave do tenant), nunca na plataforma.
      const chaveTenant = await tenantsSvc.segredo(pedido.tenantId, 'stripe');
      if (!chaveTenant) return { ok: true, pagamentoOnline: false, pedidoId: pedido.id,
        erro: 'pagamento_online_nao_configurado',
        aviso: 'Este restaurante ainda nao configurou a Stripe dele: o pedido segue sem pagamento online (combine Pix/na entrega). Configure em /configuracoes/' + pedido.tenantId };
      const stripeTenant = criarStripe({ secretKey: chaveTenant, fetchImpl,
        baseUrl: env.PUBLIC_BASE_URL || 'http://localhost:3000' });
      const r = await stripeTenant.criarSessaoPagamento({ pedidoId: pedido.id, tenantId: pedido.tenantId,
        valorCentavos: pedido.totalCentavos, descricao: `Pedido ${pedido.id}` });
      return { ...r, pagamentoOnline: r.ok, tenantId: pedido.tenantId };
    },
    'avancar-status': (b) => { const r = ag.avancar_status(b.pedidoId, b.status);
      if (r.ok) evento('status_mudou', { pedidoId: b.pedidoId, status: b.status }); return r; },
    'chamar-humano': (b) => { const r = ag.chamar_humano(b.telefone, b.motivo);
      if (r.ok) evento('handoff_humano', { telefone: b.telefone, motivo: b.motivo || 'cliente_pediu' }); return r; },
  };

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      const caminho = url.pathname;

      if (req.method === 'GET' && caminho === '/health') {
        return responder(res, 200, { ok: true, servico: 'foodflow-mvp-agente',
          stripe: stripePlataforma.modo, n8n: n8n.modo, persistencia: ag.persistenciaModo || 'memoria', ambiente: producao ? 'production' : 'development' });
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
        const corpo = JSON.parse((await lerCorpo(req)) || '{}');
        const r = ag.processar_webhook_meta(corpo);
        const perfil = await tenantsSvc.obter(tenantAtual);
        for (const m of r.novas) {
          ag.registrar_mensagem(m.telefone);
          const debito = await tenantsSvc.debitarCredito(tenantAtual);
          m.creditos = debito.ok ? { fonte: debito.fonte, saldo: debito.saldo }
            : { bloqueado: true, mensagem: debito.mensagem };
          if (debito.ok) evento('mensagem_recebida', { tenant_id: tenantAtual, telefone: m.telefone,
            texto: m.texto, system_prompt: tenantsSvc.gerarPrompt(perfil, catalogoExemplo) });
        }
        return responder(res, 200, { ...r, tenant_id: tenantAtual, restaurante: perfil?.nome });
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
        const r = ag.confirmar_pagamento(pedidoId); // aguardando_pagamento -> aceito
        if (r.ok) evento('pagamento_confirmado', { pedidoId, tenant_id: meta.tenantId || tenantAtual });
        return responder(res, r.ok ? 200 : 409, r);
      }
      const statusMatch = caminho.match(/^\/api\/status\/(.+)$/);
      if (req.method === 'GET' && statusMatch) {
        const r = ag.consultar_status(decodeURIComponent(statusMatch[1]));
        return responder(res, r.ok ? 200 : 404, r);
      }
      const ferramentaMatch = caminho.match(/^\/api\/pedido\/([a-z-]+)$/);
      if (req.method === 'POST' && ferramentaMatch) {
        if (env.API_KEY && req.headers['x-api-key'] !== env.API_KEY) {
          return responder(res, 401, { ok: false, erro: 'api_key_invalida' });
        }
        const fn = ferramentas[ferramentaMatch[1]];
        if (!fn) return responder(res, 404, { ok: false, erro: 'ferramenta_desconhecida' });
        const corpo = JSON.parse((await lerCorpo(req)) || '{}');
        const r = await fn(corpo);
        return responder(res, r && r.ok === false ? 422 : 200, r);
      }
      const configPagina = caminho.match(/^\/configuracoes\/([a-z0-9-_]+)$/);
      if (req.method === 'GET' && configPagina) {
        const perfil = await tenantsSvc.obter(configPagina[1]);
        if (!perfil) return responder(res, 404, { ok: false, erro: 'tenant_invalido' });
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        return res.end(paginaConfiguracoes(tenantsSvc.visaoPublica(perfil)));
      }
      const tenantMatch = caminho.match(/^\/api\/tenant\/([a-z0-9-_]+)\/(configuracoes|prompt|creditos|creditos\/recarregar|creditos\/debitar)$/);
      if (tenantMatch) {
        if (!autorizado(req)) return responder(res, 401, { ok: false, erro: 'api_key_invalida_ou_nao_configurada' });
        const [, tid, acao] = tenantMatch;
        const perfil = await tenantsSvc.obter(tid);
        if (!perfil) return responder(res, 404, { ok: false, erro: 'tenant_invalido' });
        if (req.method === 'GET' && acao === 'configuracoes') return responder(res, 200, { ok: true, configuracao: tenantsSvc.visaoPublica(perfil) });
        if (req.method === 'GET' && acao === 'prompt') return responder(res, 200, { ok: true, tenant_id: tid,
          restaurante: perfil.nome, system_prompt: tenantsSvc.gerarPrompt(perfil, tid === tenantAtual ? catalogoExemplo : null) });
        if (req.method === 'GET' && acao === 'creditos') return responder(res, 200, { ok: true, tenant_id: tid,
          saldo: perfil.creditos, custoPorMensagem: perfil.custoPorMensagem,
          fonte: perfil.segredos.openai ? 'chave_openai_propria' : 'creditos_foodflow' });
        if (req.method === 'POST') {
          const corpo = JSON.parse((await lerCorpo(req)) || '{}');
          const r = acao === 'configuracoes' ? await tenantsSvc.atualizarConfiguracao(tid, corpo)
            : acao === 'creditos/recarregar' ? await tenantsSvc.recarregarCreditos(tid, corpo)
            : await tenantsSvc.debitarCredito(tid, corpo);
          return responder(res, r.ok ? 200 : 422, r);
        }
        return responder(res, 405, { ok: false, erro: 'metodo_nao_permitido' });
      }
      if (req.method === 'POST' && caminho === '/api/assinatura/checkout') {
        if (!autorizado(req)) return responder(res, 401, { ok: false, erro: 'api_key_invalida_ou_nao_configurada' });
        const corpo = JSON.parse((await lerCorpo(req)) || '{}');
        if (!corpo.tenantId || !(await tenantsSvc.obter(corpo.tenantId))) return responder(res, 422, { ok: false, erro: 'tenant_invalido' });
        const r = await stripePlataforma.criarSessaoAssinatura({ tenantId: corpo.tenantId,
          valorCentavos: corpo.valorCentavos });
        return responder(res, r.ok ? 200 : 422, r);
      }
      return responder(res, 404, { ok: false, erro: 'rota_nao_encontrada' });
    } catch (e) {
      return responder(res, 400, { ok: false, erro: 'requisicao_invalida', detalhe: e.message });
    }
  });
  return { server, agente: ag, persistencia: pers, tenants: tenantsSvc };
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
