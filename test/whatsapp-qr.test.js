'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarServidor } = require('../src/server');
const { criarEvolution, mensagensEvolution } = require('../src/evolution');

const ENV = { NODE_ENV: 'test', API_KEY: 'chave-plataforma-teste',
  TENANT_KEYS_ENCRYPTION_KEY: 'frase-secreta-de-teste-para-cifrar-chaves' };
const meioDia = () => new Date('2026-12-10T15:00:00Z'); // 12h BRT

async function subir(opts = {}) {
  const { server, tenants } = criarServidor({ env: ENV, agora: meioDia, ...opts });
  await new Promise((r) => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const cad = await fetch(`${base}/api/restaurantes`, { method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': ENV.API_KEY },
    body: JSON.stringify({ tenantId: 'wilson-pizza', nome: 'Wilson Pizzas' }) });
  // Wilson já é restaurante cadastrado (tenant padrão): token via rotação.
  const corpoCad = await cad.json();
  const token = corpoCad.token || (await tenants.rotacionarToken('wilson-pizza')).token;
  return { server, tenants, base, token };
}

test('sem Evolution configurada: QR pendente, página explica e nada quebra', async (t) => {
  const { server, base, token } = await subir();
  t.after(() => server.close());
  const r = await fetch(`${base}/api/tenant/wilson-pizza/whatsapp-qr/conectar`,
    { method: 'POST', headers: { 'x-tenant-token': token } });
  const d = await r.json();
  assert.equal(r.status, 200);
  assert.equal(d.configurado, false);
  assert.match(d.aviso, /EVOLUTION_API_URL/);
  const pagina = await (await fetch(`${base}/configuracoes/wilson-pizza`)).text();
  assert.match(pagina, /QR Code/);
  assert.match(pagina, /ainda não foi liberada/);
});

test('com Evolution: gera QR, status conectado e webhook cai no tenant certo', async (t) => {
  const chamadas = [];
  const fetchFake = async (url, opts = {}) => {
    chamadas.push({ url, corpo: opts.body ? JSON.parse(opts.body) : null, apikey: opts.headers?.apikey });
    const json = (obj, status = 200) => ({ status, json: async () => obj });
    if (url.endsWith('/instance/create')) return json({ instance: { instanceName: 'foodflow-wilson-pizza' } }, 201);
    if (url.includes('/instance/connect/')) return json({ base64: 'aGVsbG8=' });
    if (url.includes('/instance/connectionState/')) return json({ instance: { state: 'open' } });
    return json({}, 404);
  };
  const eventos = [];
  const { server, base, token, tenants } = await subir({
    fetchImpl: fetchFake,
    env: { ...ENV, EVOLUTION_API_URL: 'https://evolution.exemplo', EVOLUTION_API_KEY: 'chave-evo',
      PUBLIC_BASE_URL: 'https://foodflow.exemplo' },
    n8n: { modo: 'real', enviarEvento: async (tipo, dados) => eventos.push({ tipo, dados }) },
  });
  t.after(() => server.close());

  const semToken = await fetch(`${base}/api/tenant/wilson-pizza/whatsapp-qr/conectar`, { method: 'POST' });
  assert.equal(semToken.status, 401);

  const r = await fetch(`${base}/api/tenant/wilson-pizza/whatsapp-qr/conectar`,
    { method: 'POST', headers: { 'x-tenant-token': token } });
  const d = await r.json();
  assert.equal(d.estado, 'aguardando_qr');
  assert.equal(d.qrBase64, 'data:image/png;base64,aGVsbG8=');
  const create = chamadas.find((c) => c.url.endsWith('/instance/create'));
  assert.equal(create.apikey, 'chave-evo');
  assert.equal(create.corpo.instanceName, 'foodflow-wilson-pizza');
  assert.equal(create.corpo.webhook.url, 'https://foodflow.exemplo/webhooks/evolution/wilson-pizza');

  const st = await (await fetch(`${base}/api/tenant/wilson-pizza/whatsapp-qr/status`,
    { headers: { 'x-tenant-token': token } })).json();
  assert.equal(st.estado, 'conectado');

  const pagina = await (await fetch(`${base}/configuracoes/wilson-pizza`)).text();
  assert.match(pagina, /Gerar QR Code/);

  const antes = (await tenants.obterExistente('wilson-pizza')).creditos;
  const hook = await fetch(`${base}/webhooks/evolution/wilson-pizza`, { method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ event: 'messages.upsert', instance: 'foodflow-wilson-pizza', data: {
      key: { remoteJid: '5587999998888@s.whatsapp.net', fromMe: false, id: 'MSG1' },
      message: { conversation: 'Quero uma pizza grande' }, messageTimestamp: 1 } }) });
  const hd = await hook.json();
  assert.equal(hd.novas.length, 1);
  assert.equal(hd.tenant_id, 'wilson-pizza');
  assert.equal((await tenants.obterExistente('wilson-pizza')).creditos, antes - 1);
  assert.equal(eventos.at(-1).tipo, 'mensagem_recebida');
  assert.equal(eventos.at(-1).dados.tenant_id, 'wilson-pizza');

  // Repetição do mesmo id não debita de novo; mensagem própria/grupo é ignorada.
  const deNovo = await (await fetch(`${base}/webhooks/evolution/wilson-pizza`, { method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ event: 'messages.upsert', data: [
      { key: { remoteJid: '5587999998888@s.whatsapp.net', fromMe: false, id: 'MSG1' },
        message: { conversation: 'de novo' } },
      { key: { remoteJid: '5587999998888@s.whatsapp.net', fromMe: true, id: 'MSG2' },
        message: { conversation: 'minha' } },
      { key: { remoteJid: '123@g.us', fromMe: false, id: 'MSG3' },
        message: { conversation: 'grupo' } }] }) })).json();
  assert.equal(deNovo.novas.length, 0);
  assert.equal(deNovo.duplicadas, 1);
});

test('mensagensEvolution e cliente sem credencial não inventam nada', async () => {
  assert.deepEqual(mensagensEvolution({ event: 'connection.update', data: {} }), []);
  const evo = criarEvolution({});
  assert.equal(evo.configurado, false);
  assert.equal((await evo.conectar('x')).erro, 'evolution_nao_configurada');
});
