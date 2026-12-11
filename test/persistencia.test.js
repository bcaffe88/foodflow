'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarAgente } = require('../src/agente');
const { catalogoExemplo } = require('../src/catalogo');
const { criarPersistencia, criarPersistenciaMemoria, criarPersistenciaPostgres } = require('../src/persistencia');
const { criarServidor } = require('../src/server');

const TEL = '5587999990000';
const agora19h = () => new Date(Date.UTC(2026, 11, 9, 22, 0));

test('sem DATABASE_URL cai para memória; com URL escolhe postgres', () => {
  assert.equal(criarPersistencia({ databaseUrl: '' }).modo, 'memoria');
  assert.equal(criarPersistencia({ databaseUrl: undefined }).modo, 'memoria');
  assert.equal(criarPersistencia({ databaseUrl: 'postgres://u:p@host:5432/db' }).modo, 'postgres');
});

test('memória: isolamento entre tenants', async () => {
  const pers = criarPersistenciaMemoria();
  await pers.salvarPedido({ id: 'PED-0001', tenantId: 'loja-a', telefone: TEL, status: 'aceito' });
  await pers.salvarPedido({ id: 'PED-0001', tenantId: 'loja-b', telefone: TEL, status: 'preparo' });
  assert.equal((await pers.carregarPedido('loja-a', 'PED-0001')).status, 'aceito');
  assert.equal((await pers.carregarPedido('loja-b', 'PED-0001')).status, 'preparo');
  assert.equal((await pers.carregarPedidos('loja-c')).length, 0);
  assert.equal(await pers.registrarMensagemVista('loja-a', 'm1'), true);
  assert.equal(await pers.registrarMensagemVista('loja-a', 'm1'), false); // duplicada
  assert.equal(await pers.registrarMensagemVista('loja-b', 'm1'), true);  // outro tenant
});

test('agente persiste e sobrevive a restart (mesma persistência)', async () => {
  const pers = criarPersistenciaMemoria();
  const a1 = criarAgente({ catalogo: catalogoExemplo, agora: agora19h, persistencia: pers });
  await a1.preparar();
  a1.adicionar_ao_carrinho(TEL, { itemId: 'pizza-mussarela', tamanhoId: 'grande' });
  const fechado = a1.fechar_pedido(TEL, { bairro: 'centro', endereco: 'Rua A, 1', confirmado: true });
  assert.equal(fechado.ok, true);
  a1.confirmar_pagamento(fechado.pedido.id);
  a1.processar_webhook_meta({ entry: [{ changes: [{ value: { messages: [{ id: 'w9', from: TEL, type: 'text', text: { body: 'oi' } }] } }] }] });
  a1.adicionar_ao_carrinho(TEL, { itemId: 'refri-2l' }); // carrinho aberto p/ depois
  await a1.flushPersistencia();

  // "Restart": agente novo lendo da mesma persistência.
  const a2 = criarAgente({ catalogo: catalogoExemplo, agora: agora19h, persistencia: pers });
  const info = await a2.preparar();
  assert.equal(info.pedidos, 1);
  assert.equal(a2.consultar_status(fechado.pedido.id).status, 'aceito');
  assert.equal(a2.resumo_pedido(TEL).linhas.length, 1); // carrinho restaurado
  const dup = a2.processar_webhook_meta({ entry: [{ changes: [{ value: { messages: [{ id: 'w9', from: TEL, type: 'text' }] } }] }] });
  assert.equal(dup.duplicadas, 1); // idempotência sobrevive ao restart
  // ID do pedido é UUID não enumerável e não repete após restart.
  const segundo = a2.fechar_pedido(TEL, { bairro: 'centro', endereco: 'Rua A, 1', confirmado: true });
  assert.match(segundo.pedido.id, /^PED-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  assert.notEqual(segundo.pedido.id, fechado.pedido.id);
  await a2.flushPersistencia();
});

// Pool falso: registra queries e responde como o Postgres responderia.
function poolMock() {
  const queries = [];
  const pedidos = new Map();
  return {
    queries,
    async query(sql, params = []) {
      queries.push({ sql: sql.replace(/\s+/g, ' ').trim(), params });
      if (sql.includes('INSERT INTO foodflow_pedidos')) {
        pedidos.set(`${params[0]}:${params[1]}`, JSON.parse(params[4]));
        return { rows: [], rowCount: 1 };
      }
      if (sql.includes('FROM foodflow_pedidos WHERE tenant_id = $1 AND id = $2')) {
        const dados = pedidos.get(`${params[0]}:${params[1]}`);
        return { rows: dados ? [{ dados }] : [], rowCount: dados ? 1 : 0 };
      }
      if (sql.includes('INSERT INTO foodflow_mensagens_vistas')) {
        return { rows: [], rowCount: params[1] === 'dup' ? 0 : 1 };
      }
      if (sql.includes('FROM foodflow_contadores')) return { rows: [{ ultimo_pedido: 7 }], rowCount: 1 };
      return { rows: [], rowCount: 1 };
    },
    async end() {},
  };
}

test('postgres (mock): DDL multi-tenant, upsert e leitura por tenant', async () => {
  const pool = poolMock();
  const pers = criarPersistenciaPostgres({ poolImpl: pool });
  await pers.init();
  const ddls = pool.queries.map((q) => q.sql).join('\n');
  for (const tabela of ['foodflow_carrinhos', 'foodflow_pedidos', 'foodflow_mensagens_vistas', 'foodflow_handoffs', 'foodflow_contadores']) {
    assert.match(ddls, new RegExp(`CREATE TABLE IF NOT EXISTS ${tabela}`));
  }
  assert.match(ddls, /PRIMARY KEY \(tenant_id, id\)/);

  const pedido = { id: 'PED-0007', tenantId: 'loja-a', telefone: TEL, status: 'aceito', totalCentavos: 5490 };
  await pers.salvarPedido(pedido);
  const insert = pool.queries.find((q) => q.sql.includes('INSERT INTO foodflow_pedidos'));
  assert.match(insert.sql, /ON CONFLICT \(tenant_id, id\) DO UPDATE/);
  assert.deepEqual(insert.params.slice(0, 4), ['loja-a', 'PED-0007', TEL, 'aceito']);
  assert.equal(JSON.parse(insert.params[4]).totalCentavos, 5490);

  assert.equal((await pers.carregarPedido('loja-a', 'PED-0007')).status, 'aceito');
  assert.equal(await pers.carregarPedido('loja-b', 'PED-0007'), null); // isolamento
  assert.equal(await pers.registrarMensagemVista('loja-a', 'nova'), true);
  assert.equal(await pers.registrarMensagemVista('loja-a', 'dup'), false);
  assert.equal(await pers.carregarContador('loja-a'), 7);
});

test('health mostra modo de persistência (memória sem DATABASE_URL)', async (t) => {
  const { server } = criarServidor({ env: {} });
  await new Promise((r) => server.listen(0, r));
  t.after(() => server.close());
  const h = await (await fetch(`http://127.0.0.1:${server.address().port}/health`)).json();
  assert.equal(h.ok, true);
  assert.equal(h.persistencia, 'memoria');
});
