'use strict';
// E2E restaurante novo: cadastro -> token -> cardápio próprio -> pedido próprio.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarPersistenciaMemoria } = require('../src/persistencia');
const { criarServidor } = require('../src/server');
const { criarN8n } = require('../src/n8n');

const TEL = '5587999990000';
const PLATAFORMA = { 'x-api-key': 'plataforma-teste' };
const ENV = { NODE_ENV: 'production', API_KEY: 'plataforma-teste',
  TENANT_KEYS_ENCRYPTION_KEY: 'chave-de-teste-para-cifra' };

async function subir(pers = criarPersistenciaMemoria(), opts = {}) {
  const { server, tenants } = criarServidor({ env: ENV, persistencia: pers,
    fetchImpl: opts.fetchImpl, n8n: opts.n8n });
  await new Promise((r) => server.listen(0, r));
  return { server, tenants, pers, base: `http://127.0.0.1:${server.address().port}` };
}
const post = async (base, caminho, corpo, headers = {}) => {
  const resp = await fetch(base + caminho, { method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(corpo) });
  return { status: resp.status, corpo: await resp.json().catch(() => ({})) };
};
const get = async (base, caminho, headers = {}) => {
  const resp = await fetch(base + caminho, { headers });
  return { status: resp.status, texto: await resp.text() };
};

test('cadastro gera token uma vez; página não cria tenant nem expõe créditos', async (t) => {
  const { server, base } = await subir(); t.after(() => server.close());
  // Sem chave da plataforma não cadastra.
  assert.equal((await post(base, '/api/restaurantes', { nome: 'Loja Nova' })).status, 401);
  // Página de tenant inexistente: 404 e NÃO cria (cadastro depois funciona).
  assert.equal((await get(base, '/configuracoes/loja-que-nao-existe')).status, 404);
  // Wilson Pizzas Forno a Lenha já é restaurante cadastrado real (tenant padrão).
  assert.equal((await get(base, '/configuracoes/wilson-pizza')).status, 200);
  const cad = await post(base, '/api/restaurantes',
    { nome: 'Wilson Pizza', horario: { abre: 0, fecha: 0 }, whatsappPhoneNumberId: '123456' }, PLATAFORMA);
  assert.equal(cad.status, 201);
  assert.equal(cad.corpo.tenantId, 'wilson-pizza-2');
  assert.match(cad.corpo.token, /^ff_/);
  assert.ok(!JSON.stringify(cad.corpo.configuracao).includes('tokenHash'));
  // Duplicado não sobrescreve nem emite token novo.
  const dup = await post(base, '/api/restaurantes', { nome: 'Wilson Pizza', tenantId: 'wilson-pizza' }, PLATAFORMA);
  assert.equal(dup.status, 409); assert.equal(dup.corpo.token, undefined);
  // Página pública existe, sem saldo de créditos.
  const pagina = await get(base, '/configuracoes/wilson-pizza');
  assert.equal(pagina.status, 200);
  assert.doesNotMatch(pagina.texto, /Créditos de atendimento/);
  assert.match(pagina.texto, /Token de acesso do restaurante/);
  assert.doesNotMatch(pagina.texto, /sk_test|sk_live|senha de teste|usu[aá]rio demo|demonstra[cç][aã]o/i);
});

test('restaurante salva as próprias chaves com o token dele, não com a API_KEY', async (t) => {
  const { server, base, tenants } = await subir(); t.after(() => server.close());
  const cad = await post(base, '/api/restaurantes', { nome: 'Loja Token' }, PLATAFORMA);
  const { tenantId, token } = cad.corpo;
  const semToken = await post(base, `/api/tenant/${tenantId}/configuracoes`,
    { stripeSecretKey: 'sk_test_doRestaurante9999' });
  assert.equal(semToken.status, 401);
  const tokenErrado = await post(base, `/api/tenant/${tenantId}/configuracoes`,
    { stripeSecretKey: 'sk_test_doRestaurante9999' }, { 'x-tenant-token': 'ff_errado' });
  assert.equal(tokenErrado.status, 401);
  const ok = await post(base, `/api/tenant/${tenantId}/configuracoes`,
    { stripeSecretKey: 'sk_test_doRestaurante9999' }, { 'x-tenant-token': token });
  assert.equal(ok.status, 200);
  assert.equal(ok.corpo.configuracao.stripeConfigurada, true);
  assert.equal(await tenants.segredo(tenantId, 'stripe'), 'sk_test_doRestaurante9999');
  // Recarga de créditos continua só da plataforma.
  assert.equal((await post(base, `/api/tenant/${tenantId}/creditos/recarregar`,
    { quantidade: 10 }, { 'x-tenant-token': token })).status, 401);
  assert.equal((await post(base, `/api/tenant/${tenantId}/creditos/recarregar`,
    { quantidade: 10 }, PLATAFORMA)).status, 200);
  // Rotação: token antigo morre, novo funciona.
  const rot = await post(base, `/api/tenant/${tenantId}/token/rotacionar`, {}, { 'x-tenant-token': token });
  assert.equal(rot.status, 200);
  assert.equal((await post(base, `/api/tenant/${tenantId}/configuracoes`,
    { tom: 'direto' }, { 'x-tenant-token': token })).status, 401);
  assert.equal((await post(base, `/api/tenant/${tenantId}/configuracoes`,
    { tom: 'direto' }, { 'x-tenant-token': rot.corpo.token })).status, 200);
});

test('cardápio próprio por tenant: pedido usa preço dele, isolado do exemplo, ID uuid', async (t) => {
  let auth;
  const { server, base } = await subir(undefined, { fetchImpl: async (url, opts) => {
    auth = opts.headers.Authorization;
    return { ok: true, json: async () => ({ id: 'cs_wilson', url: 'https://checkout.exemplo/cs_wilson' }) };
  } });
  t.after(() => server.close());
  const cad = await post(base, '/api/restaurantes',
    { nome: 'Wilson Pizza', horario: { abre: 0, fecha: 0 } }, PLATAFORMA);
  const { tenantId, token } = cad.corpo;
  const tk = { 'x-tenant-token': token };
  // Sem cardápio, pedido do tenant é recusado (não cai no exemplo).
  const semCatalogo = await post(base, '/api/pedido/adicionar',
    { tenantId, telefone: TEL, itemId: 'pizza-mussarela', tamanhoId: 'grande' }, PLATAFORMA);
  assert.equal(semCatalogo.corpo.erro, 'catalogo_nao_cadastrado');
  // Cadastra cardápio próprio com o token.
  const cat = await post(base, `/api/tenant/${tenantId}/catalogo`, {
    horario: { abre: 0, fecha: 0 }, taxasEntrega: { centro: 300 },
    itens: [{ nome: 'Pizza Wilson', categoria: 'pizzas', precoCentavos: 6000 },
            { nome: 'Suco Wilson', categoria: 'bebidas', preco: 9.5 }],
  }, tk);
  assert.equal(cat.status, 200);
  assert.equal(cat.corpo.catalogo.itens[0].id, 'pizza-wilson');
  // Item do exemplo não existe no tenant; item do tenant não vaza pro exemplo.
  assert.equal((await post(base, '/api/pedido/adicionar',
    { tenantId, telefone: TEL, itemId: 'pizza-mussarela' }, PLATAFORMA)).corpo.erro, 'item_nao_encontrado');
  assert.equal((await post(base, '/api/pedido/adicionar',
    { telefone: TEL, itemId: 'pizza-wilson' }, PLATAFORMA)).corpo.erro, 'item_nao_encontrado');
  // Pedido completo no tenant, preço do cardápio dele (6000 + 950 + 300).
  await post(base, '/api/pedido/adicionar', { tenantId, telefone: TEL, itemId: 'pizza-wilson' }, PLATAFORMA);
  await post(base, '/api/pedido/adicionar', { tenantId, telefone: TEL, itemId: 'suco-wilson' }, PLATAFORMA);
  const fechado = await post(base, '/api/pedido/fechar',
    { tenantId, telefone: TEL, bairro: 'centro', endereco: 'Rua B, 2', confirmado: true }, PLATAFORMA);
  assert.equal(fechado.corpo.ok, true);
  assert.equal(fechado.corpo.pedido.tenantId, tenantId);
  assert.equal(fechado.corpo.pedido.totalCentavos, 7250);
  assert.match(fechado.corpo.pedido.id, /^PED-[0-9a-f-]{36}$/);
  const st = await get(base, `/api/status/${fechado.corpo.pedido.id}`);
  assert.equal(JSON.parse(st.texto).status, 'aguardando_pagamento');
  // Pagamento na Stripe do restaurante (chave salva com o token dele).
  await post(base, `/api/tenant/${tenantId}/configuracoes`,
    { stripeSecretKey: 'sk_test_wilson123456' }, tk);
  const pag = await post(base, '/api/pedido/gerar-pagamento',
    { pedidoId: fechado.corpo.pedido.id }, PLATAFORMA);
  assert.equal(pag.corpo.pagamentoOnline, true);
  assert.equal(auth, 'Bearer sk_test_wilson123456');
});

test('catálogo e token sobrevivem a restart; WhatsApp resolve tenant pelo phone_number_id', async (t) => {
  const pers = criarPersistenciaMemoria();
  const eventos = [];
  const n8n = criarN8n({ webhookUrl: 'https://n8n.exemplo/hook', sleep: async () => {},
    fetchImpl: async (url, opts) => { eventos.push(JSON.parse(opts.body)); return { ok: true, status: 200 }; } });
  const um = await subir(pers, { n8n }); t.after(() => um.server.close());
  const cad = await post(um.base, '/api/restaurantes',
    { nome: 'Wilson Pizza', horario: { abre: 0, fecha: 0 }, whatsappPhoneNumberId: '999888' }, PLATAFORMA);
  const { tenantId, token } = cad.corpo;
  await post(um.base, `/api/tenant/${tenantId}/catalogo/itens`,
    { nome: 'Pizza Wilson', precoCentavos: 6000, categoria: 'pizzas' }, { 'x-tenant-token': token });
  await post(um.base, `/api/tenant/${tenantId}/catalogo`,
    { horario: { abre: 0, fecha: 0 }, taxasEntrega: { centro: 300 },
      itens: [{ nome: 'Pizza Wilson', categoria: 'pizzas', precoCentavos: 6000 }] },
    { 'x-tenant-token': token });
  um.server.close();

  // Restart: servidor novo, mesma persistência.
  const dois = await subir(pers, { n8n }); t.after(() => dois.server.close());
  const cat = await get(dois.base, `/api/tenant/${tenantId}/catalogo`, { 'x-tenant-token': token });
  assert.equal(cat.status, 200); // token (hash) persistiu
  assert.match(cat.texto, /Pizza Wilson/);
  const add = await post(dois.base, '/api/pedido/adicionar',
    { tenantId, telefone: TEL, itemId: 'pizza-wilson' }, PLATAFORMA);
  assert.equal(add.corpo.ok, true);
  // Webhook WhatsApp sem tenant explícito: phone_number_id escolhe o Wilson.
  const payload = { entry: [{ changes: [{ value: {
    metadata: { phone_number_id: '999888' },
    messages: [{ id: 'w-wilson-1', from: TEL, type: 'text', text: { body: 'oi' } }],
  } }] }] };
  const wh = await post(dois.base, '/webhooks/whatsapp', payload);
  assert.equal(wh.corpo.tenant_id, tenantId);
  assert.equal(wh.corpo.novas[0].creditos.saldo, 49); // debitou do Wilson
  await new Promise((r) => setTimeout(r, 30));
  const ev = eventos.find((e) => e.tipo === 'mensagem_recebida');
  assert.equal(ev.dados.tenant_id, tenantId);
  assert.match(ev.dados.system_prompt, /Wilson Pizza/);
  assert.match(ev.dados.system_prompt, /Pizza Wilson/);
});
