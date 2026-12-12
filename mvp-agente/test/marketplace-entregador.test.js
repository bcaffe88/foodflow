'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarServidor } = require('../src/server');
const { criarPersistenciaMemoria } = require('../src/persistencia');

async function subir(t) {
  const persistencia = criarPersistenciaMemoria();
  const { server, tenants, agente } = criarServidor({
    env: { NODE_ENV: 'test', API_KEY: 'chave-teste' }, persistencia,
    agora: () => new Date(Date.UTC(2026, 11, 11, 22, 0)),
  });
  await agente.preparar();
  await new Promise((r) => server.listen(0, r));
  t.after(() => server.close());
  return { tenants, base: `http://127.0.0.1:${server.address().port}` };
}

test('marketplace: Ver cardápios lista restaurantes reais, Wilson é um deles', async (t) => {
  const { base, tenants } = await subir(t);
  const maria = await tenants.cadastrar({ nome: 'Lanchonete da Maria' });
  await tenants.adicionarItem(maria.tenantId, { nome: 'X-Burger', categoria: 'lanches', precoCentavos: 2500 });
  const semCardapio = await tenants.cadastrar({ nome: 'Loja Sem Cardapio' });
  assert.ok(semCardapio.ok);

  const api = await (await fetch(`${base}/api/cardapios`)).json();
  const nomes = api.restaurantes.map((r) => r.nome);
  assert.ok(nomes.includes('Wilson Pizzas Forno a Lenha'), nomes.join(','));
  assert.ok(nomes.includes('Lanchonete da Maria'));
  assert.ok(!nomes.includes('Loja Sem Cardapio')); // sem cardápio não entra
  assert.ok(!JSON.stringify(api).match(/token|creditos|segredo/i));

  for (const caminho of ['/', '/cardapios']) {
    const html = await (await fetch(base + caminho)).text();
    assert.match(html, /Ver cardápios/, caminho);
    assert.match(html, /Wilson Pizzas Forno a Lenha/, caminho);
    assert.match(html, /Lanchonete da Maria/, caminho);
    assert.match(html, /R\$ 297\/mês/, caminho);
    assert.match(html, /href="\/cadastro\/restaurante"/, caminho);
    assert.doesNotMatch(html, /motoboy/i, caminho);
    assert.doesNotMatch(html, /Ver cardápio da Wilson/, caminho);
  }
});

test('entregador: rotas canônicas, legado motoboy redireciona, conta antiga entra', async (t) => {
  const { base } = await subir(t);
  for (const [de, para] of [['/login/motoboy', '/login/entregador'],
    ['/cadastro/motoboy', '/cadastro/entregador'], ['/painel/motoboy', '/painel/entregador']]) {
    const r = await fetch(base + de, { redirect: 'manual' });
    assert.equal(r.status, 301, de);
    assert.equal(r.headers.get('location'), para);
  }
  const pagina = await (await fetch(`${base}/login/entregador`)).text();
  assert.match(pagina, /Entregador/);
  assert.doesNotMatch(pagina, /motoboy/i);

  // Cadastro pelo nome legado grava papel canônico; login como entregador funciona.
  const cad = await fetch(`${base}/api/auth/cadastro/motoboy`, { method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nome: 'Carlos', email: 'carlos@entrega.com', senha: 'senha-forte-3' }) });
  assert.equal(cad.status, 201);
  assert.equal((await cad.json()).usuario.papel, 'entregador');
  const login = await fetch(`${base}/api/auth/login`, { method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ papel: 'entregador', email: 'carlos@entrega.com', senha: 'senha-forte-3' }) });
  assert.equal(login.status, 200);
  const cookie = login.headers.get('set-cookie').split(';')[0];
  const painel = await fetch(`${base}/api/painel/entregador`, { headers: { Cookie: cookie } });
  assert.equal(painel.status, 200);
  assert.ok(login.headers.get('x-request-id'));
});
