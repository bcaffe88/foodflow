'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { criarAgente } = require('../src/agente');
const { catalogoExemplo } = require('../src/catalogo');
const { criarStripe } = require('../src/stripe');
const { criarN8n } = require('../src/n8n');
const { criarServidor } = require('../src/server');

const TEL = '5587999990000';
function agenteAberto() { // 19h: dentro do horário 18-23
  return criarAgente({ catalogo: catalogoExemplo, agora: () => new Date(Date.UTC(2026, 11, 9, 22, 0)) });
}
async function subir(opts = {}) {
  const agente = opts.agente || agenteAberto();
  const { server } = criarServidor({ agente, env: opts.env || {}, stripe: opts.stripe, n8n: opts.n8n });
  await new Promise((r) => server.listen(0, r));
  return { server, agente, base: `http://127.0.0.1:${server.address().port}` };
}
const post = async (base, caminho, corpo, headers = {}) => {
  const resp = await fetch(base + caminho, { method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers }, body: typeof corpo === 'string' ? corpo : JSON.stringify(corpo) });
  return { status: resp.status, corpo: await resp.json().catch(() => ({})) };
};
async function pedidoAguardando(base) {
  await post(base, '/api/pedido/adicionar', { telefone: TEL, itemId: 'pizza-mussarela', tamanhoId: 'grande' });
  const r = await post(base, '/api/pedido/fechar', { telefone: TEL, bairro: 'centro', endereco: 'Rua A, 1', confirmado: true });
  assert.equal(r.corpo.ok, true);
  return r.corpo.pedido.id;
}

test('health e fluxo HTTP completo até status', async (t) => {
  const { server, base } = await subir(); t.after(() => server.close());
  const h = await (await fetch(base + '/health')).json();
  assert.equal(h.ok, true); assert.equal(h.stripe, 'mock'); assert.equal(h.n8n, 'mock');
  const id = await pedidoAguardando(base);
  const st = await (await fetch(`${base}/api/status/${id}`)).json();
  assert.equal(st.status, 'aguardando_pagamento');
  const pag = await post(base, '/api/pedido/gerar-pagamento', { pedidoId: id });
  assert.equal(pag.corpo.pagamentoOnline, false); // sem Stripe do restaurante: sem pagamento online
});

test('webhook WhatsApp HTTP com idempotência', async (t) => {
  const { server, base } = await subir(); t.after(() => server.close());
  const payload = { entry: [{ changes: [{ value: { messages: [{ id: 'w1', from: TEL, type: 'text', text: { body: 'oi' } }] } }] }] };
  const a = await post(base, '/webhooks/whatsapp', payload);
  const b = await post(base, '/webhooks/whatsapp', payload);
  assert.equal(a.corpo.novas.length, 1); assert.equal(b.corpo.duplicadas, 1);
});

test('stripe mock sem chave e real com fetch injetado', async () => {
  const mock = criarStripe({ secretKey: '', webhookSecret: '' });
  const r1 = await mock.criarSessaoPagamento({ pedidoId: 'PED-0001', valorCentavos: 5490 });
  assert.equal(r1.mock, true);
  let chamada;
  const real = criarStripe({ secretKey: 'sk_test_ficticia', webhookSecret: '',
    fetchImpl: async (url, opts) => { chamada = { url, opts };
      return { ok: true, json: async () => ({ id: 'cs_123', url: 'https://checkout.exemplo/cs_123' }) }; } });
  const r2 = await real.criarSessaoPagamento({ pedidoId: 'PED-0001', valorCentavos: 5490 });
  assert.equal(r2.sessionId, 'cs_123');
  assert.match(chamada.opts.body, /unit_amount%5D=5490|unit_amount\]=5490/);
  assert.match(chamada.opts.headers.Authorization, /^Bearer /);
});

test('webhook Stripe assinado confirma pagamento; sem segredo em produção recusa', async (t) => {
  const segredo = 'whsec_teste_ficticio';
  const stripe = criarStripe({ secretKey: '', webhookSecret: segredo });
  const eventosN8n = [];
  const n8n = criarN8n({ webhookUrl: 'https://n8n.exemplo/webhook',
    fetchImpl: async (url, opts) => { eventosN8n.push(JSON.parse(opts.body)); return { ok: true, status: 200 }; },
    sleep: async () => {} });
  const { server, base } = await subir({ stripe, n8n, env: { NODE_ENV: 'production' } });
  t.after(() => server.close());
  const id = await pedidoAguardando(base);
  const raw = JSON.stringify({ type: 'checkout.session.completed',
    data: { object: { payment_status: 'paid', metadata: { pedidoId: id } } } });
  const ts = Math.floor(Date.now() / 1000);
  const assinatura = crypto.createHmac('sha256', segredo).update(`${ts}.${raw}`).digest('hex');
  const ruim = await post(base, '/webhooks/stripe', raw, { 'stripe-signature': `t=${ts},v1=deadbeef` });
  assert.equal(ruim.status, 400);
  const bom = await post(base, '/webhooks/stripe', raw, { 'stripe-signature': `t=${ts},v1=${assinatura}` });
  assert.equal(bom.corpo.ok, true); assert.equal(bom.corpo.pedido.status, 'aceito');
  await new Promise((r) => setTimeout(r, 20));
  assert.ok(eventosN8n.some((e) => e.tipo === 'pagamento_confirmado'));
  assert.ok(eventosN8n.some((e) => e.tipo === 'pedido_criado'));

  const semSegredo = await subir({ stripe: criarStripe({ secretKey: '', webhookSecret: '' }),
    env: { NODE_ENV: 'production' } });
  t.after(() => semSegredo.server.close());
  const recusado = await post(semSegredo.base, '/webhooks/stripe', raw);
  assert.equal(recusado.status, 503);
});

test('n8n: retry até sucesso e falha não lança', async () => {
  let n = 0;
  const n8n = criarN8n({ webhookUrl: 'https://n8n.exemplo/webhook', sleep: async () => {},
    fetchImpl: async () => { n += 1; return n < 3 ? { ok: false, status: 500 } : { ok: true, status: 200 }; } });
  const r = await n8n.enviarEvento('pedido_criado', { pedidoId: 'PED-0001' });
  assert.equal(r.enviado, true); assert.equal(r.tentativas, 3);
  const falho = criarN8n({ webhookUrl: 'https://n8n.exemplo/webhook', sleep: async () => {},
    fetchImpl: async () => { throw new Error('rede caiu'); } });
  const r2 = await falho.enviarEvento('status_mudou', {});
  assert.equal(r2.ok, false); assert.equal(r2.enviado, false);
  const mock = criarN8n({ webhookUrl: '' });
  assert.equal((await mock.enviarEvento('handoff_humano', {})).mock, true);
});
