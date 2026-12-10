'use strict';
const http = require('node:http');
const { criarAgente } = require('./agente');
const { catalogoExemplo } = require('./catalogo');
const { criarStripe } = require('./stripe');
const { criarN8n } = require('./n8n');
const { criarPersistencia } = require('./persistencia');

function criarServidor({ agente, stripe = criarStripe(), n8n = criarN8n(),
  env = process.env, persistencia } = {}) {
  // DATABASE_URL presente -> Postgres multi-tenant; sem ela -> memória.
  const pers = persistencia || (agente ? null : criarPersistencia({ databaseUrl: env.DATABASE_URL }));
  const ag = agente || criarAgente({ catalogo: catalogoExemplo, persistencia: pers });
  const producao = env.NODE_ENV === 'production';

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
  const evento = (tipo, dados) => { n8n.enviarEvento(tipo, dados).catch(() => {}); };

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
      if (pedido.status !== 'aguardando_pagamento') return { ok: false, erro: 'pedido_nao_aguarda_pagamento', status: pedido.status };
      return stripe.criarSessaoPagamento({ pedidoId: pedido.id, valorCentavos: pedido.totalCentavos,
        descricao: `Pedido ${pedido.id}` });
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
          stripe: stripe.modo, n8n: n8n.modo, persistencia: ag.persistenciaModo || 'memoria', ambiente: producao ? 'production' : 'development' });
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
        for (const m of r.novas) ag.registrar_mensagem(m.telefone);
        return responder(res, 200, r);
      }
      if (req.method === 'POST' && caminho === '/webhooks/stripe') {
        const raw = await lerCorpo(req);
        if (!stripe.temWebhookSecret) {
          // Modo seguro: sem segredo, em produção recusa; fora dela, só mock explícito.
          if (producao) return responder(res, 503, { ok: false, erro: 'webhook_secret_nao_configurado' });
          return responder(res, 200, { ok: true, mock: true, aviso: 'sem STRIPE_WEBHOOK_SECRET: evento ignorado' });
        }
        const verif = stripe.verificarAssinatura(raw, req.headers['stripe-signature']);
        if (!verif.ok) return responder(res, 400, { ok: false, erro: verif.erro });
        const eventoStripe = JSON.parse(raw || '{}');
        const pedidoId = stripe.pedidoPagoDoEvento(eventoStripe);
        if (!pedidoId) return responder(res, 200, { ok: true, ignorado: eventoStripe.type || null });
        const r = ag.confirmar_pagamento(pedidoId); // aguardando_pagamento -> aceito
        if (r.ok) evento('pagamento_confirmado', { pedidoId });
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
      return responder(res, 404, { ok: false, erro: 'rota_nao_encontrada' });
    } catch (e) {
      return responder(res, 400, { ok: false, erro: 'requisicao_invalida', detalhe: e.message });
    }
  });
  return { server, agente: ag, persistencia: pers };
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
