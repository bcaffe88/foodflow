'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarAgente } = require('../src/agente');
const { catalogoExemplo } = require('../src/catalogo');
const { criarPersistenciaMemoria } = require('../src/persistencia');
const { criarTenants } = require('../src/tenants');
const { criarServidor } = require('../src/server');
const { criarN8n } = require('../src/n8n');

const TEL = '5587999990000';
async function subir(opts = {}) {
  const agente = criarAgente({ catalogo: catalogoExemplo, agora: () => new Date(Date.UTC(2026, 11, 9, 22, 0)) });
  const { server, tenants } = criarServidor({ agente, env: opts.env || {}, fetchImpl: opts.fetchImpl,
    persistencia: criarPersistenciaMemoria(), n8n: opts.n8n });
  await new Promise((r) => server.listen(0, r));
  return { server, tenants, base: `http://127.0.0.1:${server.address().port}` };
}
const post = async (base, caminho, corpo, headers = {}) => {
  const resp = await fetch(base + caminho, { method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(corpo) });
  return { status: resp.status, corpo: await resp.json().catch(() => ({})) };
};
async function pedido(base) {
  await post(base, '/api/pedido/adicionar', { telefone: TEL, itemId: 'pizza-mussarela', tamanhoId: 'grande' });
  const r = await post(base, '/api/pedido/fechar', { telefone: TEL, bairro: 'centro', endereco: 'Rua A, 1', confirmado: true });
  return r.corpo.pedido.id;
}

test('tenant: segredos cifrados, nunca expostos, isolamento entre restaurantes', async () => {
  const tenants = criarTenants({ persistencia: criarPersistenciaMemoria(), catalogo: catalogoExemplo, env: {} });
  const r = await tenants.atualizarConfiguracao('pizzaria-exemplo',
    { stripeSecretKey: 'sk_test_chaveficticia1234', openaiApiKey: 'sk-ficticia12345678' });
  assert.equal(r.ok, true);
  assert.equal(r.configuracao.stripeConfigurada, true);
  assert.ok(!JSON.stringify(r).includes('chaveficticia'));
  assert.equal(await tenants.segredo('pizzaria-exemplo', 'stripe'), 'sk_test_chaveficticia1234');
  assert.equal(await tenants.segredo('outro-restaurante', 'stripe'), null);
  const invalida = await tenants.atualizarConfiguracao('pizzaria-exemplo', { stripeSecretKey: 'nao-e-chave' });
  assert.equal(invalida.ok, false);
});

test('prompt dinâmico identifica o restaurante e o cardápio', async () => {
  const tenants = criarTenants({ persistencia: criarPersistenciaMemoria(), catalogo: catalogoExemplo, env: {} });
  await tenants.atualizarConfiguracao('pizzaria-exemplo', { nome: 'Pizzaria do Zé', regras: 'Não entregamos após 22h.' });
  const perfil = await tenants.obter('pizzaria-exemplo');
  const prompt = tenants.gerarPrompt(perfil, catalogoExemplo);
  assert.match(prompt, /Pizzaria do Zé/);
  assert.match(prompt, /tenant_id: pizzaria-exemplo/);
  assert.match(prompt, /Pizza Mussarela/);
  assert.match(prompt, /Não entregamos após 22h/);
});

test('créditos: débito, bloqueio ao zerar, recarga e chave OpenAI própria', async () => {
  const tenants = criarTenants({ persistencia: criarPersistenciaMemoria(), env: { FOODFLOW_CREDITOS_INICIAIS: '2' } });
  assert.equal((await tenants.debitarCredito('loja-a')).saldo, 1);
  assert.equal((await tenants.debitarCredito('loja-a')).saldo, 0);
  const bloqueado = await tenants.debitarCredito('loja-a');
  assert.equal(bloqueado.ok, false); assert.match(bloqueado.mensagem, /créditos/);
  assert.equal((await tenants.recarregarCreditos('loja-a', { quantidade: 10 })).saldo, 10);
  await tenants.atualizarConfiguracao('loja-b', { openaiApiKey: 'sk-ficticia12345678' });
  const proprio = await tenants.debitarCredito('loja-b');
  assert.equal(proprio.fonte, 'chave_openai_propria'); assert.equal(proprio.debitado, 0);
});

test('checkout do pedido usa Stripe do tenant; sem chave segue sem pagamento online', async (t) => {
  let auth;
  const { server, base } = await subir({ fetchImpl: async (url, opts) => {
    auth = opts.headers.Authorization;
    return { ok: true, json: async () => ({ id: 'cs_tenant', url: 'https://checkout.exemplo/cs_tenant' }) };
  } });
  t.after(() => server.close());
  const id = await pedido(base);
  const semChave = await post(base, '/api/pedido/gerar-pagamento', { pedidoId: id });
  assert.equal(semChave.corpo.pagamentoOnline, false);
  assert.match(semChave.corpo.aviso, /sem pagamento online/);
  await post(base, '/api/tenant/pizzaria-exemplo/configuracoes', { stripeSecretKey: 'sk_test_doRestaurante9999' });
  const comChave = await post(base, '/api/pedido/gerar-pagamento', { pedidoId: id });
  assert.equal(comChave.corpo.pagamentoOnline, true);
  assert.equal(auth, 'Bearer sk_test_doRestaurante9999');
  const cruzado = await post(base, '/api/pedido/gerar-pagamento', { pedidoId: id, tenantId: 'outra-loja' });
  assert.equal(cruzado.corpo.erro, 'tenant_nao_corresponde');
});

test('onboarding: página com passo a passo Stripe/OpenAI e rotas protegidas em produção', async (t) => {
  const { server, base } = await subir({ env: { NODE_ENV: 'production' } });
  t.after(() => server.close());
  const pagina = await (await fetch(`${base}/configuracoes/pizzaria-exemplo`)).text();
  assert.match(pagina, /dashboard\.stripe\.com\/apikeys/);
  assert.match(pagina, /platform\.openai\.com\/api-keys/);
  const semChave = await post(base, '/api/tenant/pizzaria-exemplo/creditos/recarregar', { quantidade: 5 });
  assert.equal(semChave.status, 401); // produção sem API_KEY: rota sensível fechada
});

test('WhatsApp debita crédito e n8n recebe tenant_id, nome e prompt', async (t) => {
  const eventos = [];
  const n8n = criarN8n({ webhookUrl: 'https://n8n.exemplo/hook', sleep: async () => {},
    fetchImpl: async (url, opts) => { eventos.push(JSON.parse(opts.body)); return { ok: true, status: 200 }; } });
  const { server, base } = await subir({ n8n });
  t.after(() => server.close());
  const payload = { entry: [{ changes: [{ value: { messages: [{ id: 'w9', from: TEL, type: 'text', text: { body: 'oi' } }] } }] }] };
  const r = await post(base, '/webhooks/whatsapp', payload);
  assert.equal(r.corpo.tenant_id, 'pizzaria-exemplo');
  assert.equal(r.corpo.novas[0].creditos.saldo, 49); // 50 iniciais - 1
  await new Promise((res) => setTimeout(res, 30));
  const ev = eventos.find((e) => e.tipo === 'mensagem_recebida');
  assert.equal(ev.dados.tenant_id, 'pizzaria-exemplo');
  assert.match(ev.dados.system_prompt, /Pizzaria Exemplo/);
});
