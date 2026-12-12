'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarServidor } = require('../src/server');
const { criarPersistenciaMemoria } = require('../src/persistencia');
const { hashSenha, verificarSenha } = require('../src/auth');

async function subir(t) {
  const persistencia = criarPersistenciaMemoria();
  const { server, tenants, agente } = criarServidor({
    env: { NODE_ENV: 'test', API_KEY: 'chave-teste' }, persistencia,
    agora: () => new Date(Date.UTC(2026, 11, 11, 22, 0)), // 19h em Ouricuri
  });
  await agente.preparar();
  await new Promise((r) => server.listen(0, r));
  t.after(() => server.close());
  return { server, tenants, persistencia, base: `http://127.0.0.1:${server.address().port}` };
}
const req = async (base, caminho, { metodo = 'GET', corpo, cookie } = {}) => {
  const resp = await fetch(base + caminho, { method: metodo, redirect: 'manual',
    headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: corpo ? JSON.stringify(corpo) : undefined });
  const texto = await resp.text();
  let json = {}; try { json = JSON.parse(texto); } catch { /* html */ }
  return { status: resp.status, json, texto, cookie: resp.headers.get('set-cookie')?.split(';')[0] };
};

test('senha guardada só como hash scrypt com salt', () => {
  const h1 = hashSenha('senha-segura-123'); const h2 = hashSenha('senha-segura-123');
  assert.match(h1, /^scrypt\$/); assert.notEqual(h1, h2);
  assert.ok(!h1.includes('senha-segura'));
  assert.equal(verificarSenha('senha-segura-123', h1), true);
  assert.equal(verificarSenha('errada', h1), false);
});

test('páginas de login/cadastro/painel dos três papéis e raiz sem referência fictícia', async (t) => {
  const { base } = await subir(t);
  for (const caminho of ['/login', '/login/restaurante', '/login/entregador', '/login/consumidor',
    '/cadastro/restaurante', '/cadastro/entregador', '/cadastro/consumidor',
    '/painel/restaurante', '/painel/entregador', '/painel/consumidor']) {
    const r = await req(base, caminho);
    assert.equal(r.status, 200, caminho);
    assert.doesNotMatch(r.texto, /demonstra|pizzaria-exemplo|usuário demo/i, caminho);
  }
  const raiz = await req(base, '/');
  assert.match(raiz.texto, /href="\/login\/restaurante"/);
  assert.match(raiz.texto, /href="\/login\/entregador"/);
  assert.match(raiz.texto, /href="\/login\/consumidor"/);
  assert.match(raiz.texto, /Ver cardápios/);
  assert.doesNotMatch(raiz.texto, /motoboy/i);
  assert.doesNotMatch(raiz.texto, /demonstra|exemplo|demo/i);
  const ficticio = await req(base, '/cardapio/pizzaria-exemplo');
  assert.equal(ficticio.status, 404);
  const legado = await req(base, '/register-driver');
  assert.equal(legado.status, 302);
});

test('fluxo completo: cadastro dos três, pedido, atribuição e entrega', async (t) => {
  const { base, tenants, persistencia } = await subir(t);
  // Wilson já cadastrada (tenant padrão real): vincular exige token dela.
  const wilson = await tenants.cadastrar({ nome: 'Outra Loja', tenantId: 'outra-loja' });
  assert.equal(wilson.ok, true);
  const semToken = await req(base, '/api/auth/cadastro/restaurante', { metodo: 'POST', corpo: {
    nome: 'Invasor', email: 'invasor@teste.com', senha: 'senha-forte-1', tenantId: 'wilson-pizza' } });
  assert.equal(semToken.status, 403);
  // Restaurante novo cria a própria loja.
  const rest = await req(base, '/api/auth/cadastro/restaurante', { metodo: 'POST', corpo: {
    nome: 'Dona Maria', email: 'maria@loja.com', senha: 'senha-forte-1', telefone: '87999990000',
    nomeRestaurante: 'Lanchonete da Maria' } });
  assert.equal(rest.status, 201);
  assert.equal(rest.json.usuario.papel, 'restaurante');
  assert.ok(rest.json.usuario.tenantId);
  assert.ok(rest.cookie?.startsWith('ff_sessao='));
  assert.ok(!JSON.stringify(rest.json).includes('senha-forte'));
  const tenantMaria = rest.json.usuario.tenantId;
  // Cardápio da loja nova + pedido do consumidor logado nela.
  const item = await req(base, `/api/tenant/${tenantMaria}/catalogo/itens`, { metodo: 'POST',
    cookie: rest.cookie, corpo: { nome: 'X-Burger', categoriaId: 'lanches', precoCentavos: 2500 } });
  assert.equal(item.status, 200, JSON.stringify(item.json));
  const cons = await req(base, '/api/auth/cadastro/consumidor', { metodo: 'POST', corpo: {
    nome: 'João Cliente', email: 'joao@teste.com', senha: 'senha-forte-2', telefone: '87988887777',
    endereco: 'Rua A, 10', bairro: 'Centro' } });
  assert.equal(cons.status, 201);
  const catalogo = await req(base, `/api/tenant/${tenantMaria}/catalogo`, { cookie: rest.cookie });
  const itemId = catalogo.json.catalogo.itens[0].id;
  const tamanhoId = catalogo.json.catalogo.itens[0].tamanhos[0].id;
  const pedido = await req(base, `/api/cardapio/${tenantMaria}/pedido`, { metodo: 'POST',
    cookie: cons.cookie, corpo: { telefone: '87988887777', endereco: 'Rua A, 10', bairro: 'Centro',
      itens: [{ itemId, tamanhoId, quantidade: 2 }], confirmado: true } });
  assert.equal(pedido.status, 201, JSON.stringify(pedido.json));
  const pedidoId = pedido.json.pedido.id;
  assert.equal(pedido.json.pedido.usuarioId, cons.json.usuario.id);
  // Consumidor vê o pedido; motoboy ainda não.
  const painelCons = await req(base, '/api/painel/consumidor', { cookie: cons.cookie });
  assert.equal(painelCons.json.pedidos.length, 1);
  const motoboy = await req(base, '/api/auth/cadastro/motoboy', { metodo: 'POST', corpo: {
    nome: 'Carlos Entregador', email: 'carlos@teste.com', senha: 'senha-forte-3',
    telefone: '87977776666', veiculo: 'Moto', placa: 'ABC1D23', tenantId: tenantMaria } });
  assert.equal(motoboy.status, 201);
  assert.equal(motoboy.json.usuario.papel, 'entregador');
  const painelMoto0 = await req(base, '/api/painel/motoboy', { cookie: motoboy.cookie });
  assert.equal(painelMoto0.json.pedidos.length, 0);
  // Papel errado não acessa painel alheio; sem sessão, 401.
  assert.equal((await req(base, '/api/painel/restaurante', { cookie: cons.cookie })).status, 403);
  assert.equal((await req(base, '/api/painel/consumidor')).status, 401);
  // Restaurante aceita, prepara, atribui motoboy; motoboy sai e entrega.
  const painelRest = await req(base, '/api/painel/restaurante', { cookie: rest.cookie });
  assert.equal(painelRest.json.pedidos.length, 1);
  assert.equal(painelRest.json.motoboys.length, 1);
  for (const status of ['aceito', 'preparo']) {
    const r = await req(base, `/api/painel/restaurante/pedidos/${pedidoId}/status`,
      { metodo: 'POST', cookie: rest.cookie, corpo: { status } });
    assert.equal(r.status, 200, status);
  }
  const atrib = await req(base, `/api/painel/restaurante/pedidos/${pedidoId}/atribuir-motoboy`,
    { metodo: 'POST', cookie: rest.cookie, corpo: { motoboyId: motoboy.json.usuario.id } });
  assert.equal(atrib.status, 200);
  const painelMoto = await req(base, '/api/painel/motoboy', { cookie: motoboy.cookie });
  assert.equal(painelMoto.json.pedidos.length, 1);
  assert.equal(painelMoto.json.pedidos[0].endereco, 'Rua A, 10');
  assert.equal((await req(base, `/api/painel/motoboy/pedidos/${pedidoId}/sair`,
    { metodo: 'POST', cookie: motoboy.cookie, corpo: {} })).status, 200);
  assert.equal((await req(base, `/api/painel/motoboy/pedidos/${pedidoId}/entregue`,
    { metodo: 'POST', cookie: motoboy.cookie, corpo: {} })).status, 200);
  const fim = await req(base, '/api/painel/consumidor', { cookie: cons.cookie });
  assert.equal(fim.json.pedidos[0].status, 'entregue');
  // Senha no banco é hash, nunca texto puro.
  const salvo = await persistencia.carregarUsuarioPorEmail('joao@teste.com');
  assert.match(salvo.senhaHash, /^scrypt\$/);
  assert.ok(!JSON.stringify(salvo).includes('senha-forte-2'));
});

test('login por papel, senha errada, e-mail duplicado e logout', async (t) => {
  const { base } = await subir(t);
  await req(base, '/api/auth/cadastro/consumidor', { metodo: 'POST', corpo: {
    nome: 'Ana', email: 'ana@teste.com', senha: 'senha-forte-9' } });
  const dup = await req(base, '/api/auth/cadastro/motoboy', { metodo: 'POST', corpo: {
    nome: 'Ana 2', email: 'ana@teste.com', senha: 'senha-forte-9' } });
  assert.equal(dup.status, 409);
  const errada = await req(base, '/api/auth/login', { metodo: 'POST',
    corpo: { papel: 'consumidor', email: 'ana@teste.com', senha: 'outra-senha' } });
  assert.equal(errada.status, 401);
  const papelErrado = await req(base, '/api/auth/login', { metodo: 'POST',
    corpo: { papel: 'motoboy', email: 'ana@teste.com', senha: 'senha-forte-9' } });
  assert.equal(papelErrado.status, 401);
  const ok = await req(base, '/api/auth/login', { metodo: 'POST',
    corpo: { papel: 'consumidor', email: 'ana@teste.com', senha: 'senha-forte-9' } });
  assert.equal(ok.status, 200);
  assert.equal((await req(base, '/api/auth/me', { cookie: ok.cookie })).json.usuario.email, 'ana@teste.com');
  await req(base, '/api/auth/logout', { metodo: 'POST', cookie: ok.cookie, corpo: {} });
  assert.equal((await req(base, '/api/auth/me', { cookie: ok.cookie })).status, 401);
  const fraca = await req(base, '/api/auth/cadastro/consumidor', { metodo: 'POST', corpo: {
    nome: 'Bia', email: 'bia@teste.com', senha: '123' } });
  assert.equal(fraca.status, 422);
});
