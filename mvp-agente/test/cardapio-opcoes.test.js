'use strict';
const { test } = require('node:test'); const assert = require('node:assert');
const { criarAgente } = require('../src/agente');
const { catalogoWilson } = require('../src/cardapio-wilson');
const { criarServidor } = require('../src/server');
const agora = () => new Date('2026-12-10T22:00:00Z'); // 19h BRT
test('pizza fracionada com borda: preço das opções', () => {
  const a = criarAgente({ catalogo: catalogoWilson, agora });
  const r = a.adicionar_ao_carrinho('87999990000', { itemId: 'monte-sua-pizza', tamanhoId: 'grande',
    opcoes: { sabores: ['calabresa', 'mussarela'], massa: ['fina'], borda: ['catupiry'] } });
  assert.equal(r.ok, true);
  // (53+50)/2=51,50 + borda grande 6,00 = 57,50
  assert.equal(r.resumo.subtotalCentavos, 5750);
  assert.deepEqual(r.resumo.linhas[0].opcoes.Sabores, ['Calabresa', 'Mussarela']);
});
test('valida min/max de sabores por tamanho', () => {
  const a = criarAgente({ catalogo: catalogoWilson, agora });
  const r = a.adicionar_ao_carrinho('1', { itemId: 'monte-sua-pizza', tamanhoId: 'pequena',
    opcoes: { sabores: ['calabresa', 'mussarela', 'bacon'], massa: ['fina'] } });
  assert.equal(r.ok, false); assert.equal(r.erro, 'opcoes_invalidas');
});
test('página pública e pedido wilson-pizza', async () => {
  const { server } = criarServidor({ env: {}, agora });
  await new Promise((res) => server.listen(0, res));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    // cadastra tenant wilson (sem API_KEY em dev)
    await fetch(base + '/api/restaurantes', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tenantId: 'wilson-pizza', nome: 'Wilson Pizzas Forno a Lenha' }) });
    const pagina = await (await fetch(base + '/cardapio/wilson-pizza')).text();
    assert.match(pagina, /Monte sua pizza/); assert.match(pagina, /Sabores/);
    const r = await fetch(base + '/api/cardapio/wilson-pizza/pedido', { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ telefone: '87999990000', endereco: 'Rua X, 1', bairro: 'centro', confirmado: true,
        itens: [{ itemId: 'monte-sua-pizza', tamanhoId: 'grande', quantidade: 1,
          opcoes: { sabores: ['calabresa'], massa: ['media'], borda: ['mussarela'] } }] }) });
    const j = await r.json();
    assert.equal(r.status, 201); assert.equal(j.pedido.totalCentavos, 5300 + 700);
  } finally { server.close(); }
});
