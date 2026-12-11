'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarAgente } = require('../src/agente');
const { catalogoWilson } = require('../src/cardapio-wilson');
const { paginaCardapio } = require('../src/cardapio-publico');
const { criarServidor } = require('../src/server');

const meioDia = () => new Date('2026-12-10T22:00:00Z'); // 19h BRT

test('cardápio Wilson: só dados reais do iFood, sem texto inventado', () => {
  const html = paginaCardapio({ nome: catalogoWilson.nome, tenantId: 'wilson-pizza' }, catalogoWilson);
  assert.match(html, /Wilson Pizzas Forno a Lenha/);
  assert.match(html, /Ouricuri-PE/);
  assert.match(html, /Avaliação 4,8 no iFood/);
  assert.match(html, /Pedido mínimo R\$ 15,00/);
  assert.match(html, /Abre às 18h/);
  assert.doesNotMatch(html, /value="centro"|poucos toques|entrega grátis/i);
  assert.match(html, /taxa de entrega é confirmada pelo restaurante/);
});

test('pedido mínimo e taxa a confirmar (bairro fora da lista)', () => {
  const a = criarAgente({ catalogo: catalogoWilson, agora: meioDia });
  const item = catalogoWilson.itens.find((i) => i.id === 'outros-agua-indaia-500ml')
    || catalogoWilson.itens[catalogoWilson.itens.length - 1];
  const add = a.adicionar_ao_carrinho('87999990000', { itemId: item.id, tamanhoId: item.tamanhos[0].id });
  assert.equal(add.ok, true, JSON.stringify(add));
  const r = a.fechar_pedido('87999990000', { bairro: 'bairro-x', endereco: 'Rua 1', confirmado: true, taxaAConfirmar: true });
  assert.equal(r.ok, false);
  assert.equal(r.erro, 'pedido_minimo_nao_atingido');
});

test('item removido do cardápio não quebra resumo e bloqueia fechamento', () => {
  const cat = structuredClone(catalogoWilson);
  const a = criarAgente({ catalogo: cat, agora: meioDia });
  const pizza = cat.itens.find((i) => i.gruposOpcoes?.length);
  const sabor = pizza.gruposOpcoes[0].opcoes[0];
  const add = a.adicionar_ao_carrinho('87999990001', { itemId: pizza.id, tamanhoId: pizza.tamanhos[0].id,
    opcoes: Object.fromEntries(pizza.gruposOpcoes.map((g) => [g.id, g.min ? [g.opcoes[0].id] : []])) });
  assert.equal(add.ok, true, JSON.stringify(add));
  a.atualizarCatalogo({ ...cat, itens: cat.itens.filter((i) => i.id !== pizza.id) });
  const resumo = a.resumo_pedido('87999990001');
  assert.equal(resumo.linhas[0].indisponivel, true);
  const r = a.fechar_pedido('87999990001', { bairro: 'centro', endereco: 'Rua 1', confirmado: true });
  assert.equal(r.erro, 'item_indisponivel_no_carrinho');
});

test('checkout público não herda carrinho antigo e valida telefone', async () => {
  const { server, agente } = criarServidor({ env: { NODE_ENV: 'test' }, agora: meioDia });
  await new Promise((r) => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const item = agente.catalogoAtual.itens[0];
    agente.adicionar_ao_carrinho('87999990002', { itemId: item.id, tamanhoId: item.tamanhos[0].id, quantidade: 3 });
    const ruim = await fetch(`${base}/api/cardapio/${agente.catalogoAtual.tenantId}/pedido`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ telefone: '123', endereco: 'Rua 1', bairro: 'centro', confirmado: true,
        itens: [{ itemId: item.id, tamanhoId: item.tamanhos[0].id, quantidade: 1 }] }) });
    assert.equal(ruim.status, 422);
    const ok = await fetch(`${base}/api/cardapio/${agente.catalogoAtual.tenantId}/pedido`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ telefone: '87999990002', endereco: 'Rua 1', bairro: 'centro', confirmado: true,
        itens: [{ itemId: item.id, tamanhoId: item.tamanhos[0].id, quantidade: 1 }] }) });
    const j = await ok.json();
    assert.equal(ok.status, 201, JSON.stringify(j));
    assert.equal(j.pedido.linhas.length, 1);
    assert.equal(j.pedido.linhas[0].quantidade, 1); // sem as 3 do carrinho antigo
    assert.equal(ok.headers.get('x-content-type-options'), 'nosniff');
  } finally { server.close(); }
});
