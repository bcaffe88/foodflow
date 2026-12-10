'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { criarAgente } = require('../src/agente');
const { catalogoExemplo } = require('../src/catalogo');

const as19h = () => new Date(Date.UTC(2026, 11, 8, 22, 0, 0));
const novoAgente = (extra = {}) => criarAgente({ catalogo: catalogoExemplo, agora: as19h, ...extra });
const TEL = '5587999990000';

test('fluxo completo: carrinho -> confirmação -> pix -> entregue', () => {
  const a = novoAgente();
  assert.equal(a.adicionar_ao_carrinho(TEL, { itemId: 'pizza-calabresa', tamanhoId: 'grande', adicionais: ['borda-catupiry'] }).ok, true);
  assert.equal(a.adicionar_ao_carrinho(TEL, { itemId: 'refri-2l' }).ok, true);
  const fechado = a.fechar_pedido(TEL, { bairro: 'Centro', endereco: 'Rua A, 123', confirmado: true });
  assert.equal(fechado.ok, true);
  assert.equal(fechado.pedido.status, 'aguardando_pagamento');
  const pix = a.gerar_pix(fechado.pedido.id);
  assert.equal(pix.ok, true);
  assert.equal(pix.pix.mock, true);
  assert.equal(a.confirmar_pagamento(fechado.pedido.id).pedido.status, 'aceito');
  assert.equal(a.avancar_status(fechado.pedido.id, 'preparo').ok, true);
  assert.equal(a.avancar_status(fechado.pedido.id, 'saiu_entrega').ok, true);
  assert.equal(a.avancar_status(fechado.pedido.id, 'entregue').ok, true);
  assert.equal(a.consultar_status(fechado.pedido.id).status, 'entregue');
});

test('preço correto com adicionais, quantidade e taxa de entrega (do catálogo)', () => {
  const a = novoAgente();
  // Pizza calabresa grande 5490 + borda 800 = 6290; x2 = 12580. Refri 1200. Subtotal 13780.
  a.adicionar_ao_carrinho(TEL, { itemId: 'pizza-calabresa', tamanhoId: 'grande', adicionais: ['borda-catupiry'], quantidade: 2 });
  a.adicionar_ao_carrinho(TEL, { itemId: 'refri-2l' });
  const resumo = a.resumo_pedido(TEL, 'Vila Nova'); // taxa 700
  assert.equal(resumo.subtotalCentavos, 13780);
  assert.equal(resumo.taxaEntregaCentavos, 700);
  assert.equal(resumo.totalCentavos, 14480);
});

test('confirmação explícita é obrigatória para fechar', () => {
  const a = novoAgente();
  a.adicionar_ao_carrinho(TEL, { itemId: 'brownie' });
  const semConfirmar = a.fechar_pedido(TEL, { bairro: 'Centro', endereco: 'Rua A, 123' });
  assert.equal(semConfirmar.ok, false);
  assert.equal(semConfirmar.erro, 'confirmacao_necessaria');
  assert.equal(a._estado.pedidos.size, 0);
});

test('item indisponível e bairro não atendido são recusados', () => {
  const a = novoAgente();
  assert.equal(a.adicionar_ao_carrinho(TEL, { itemId: 'pizza-portuguesa', tamanhoId: 'grande' }).erro, 'item_indisponivel');
  a.adicionar_ao_carrinho(TEL, { itemId: 'brownie' });
  assert.equal(a.fechar_pedido(TEL, { bairro: 'Bairro Longe', endereco: 'Rua B, 1', confirmado: true }).erro, 'bairro_nao_atendido');
});

test('transição de status inválida é recusada', () => {
  const a = novoAgente();
  a.adicionar_ao_carrinho(TEL, { itemId: 'brownie' });
  const { pedido } = a.fechar_pedido(TEL, { bairro: 'Centro', endereco: 'Rua A, 123', confirmado: true });
  const salto = a.avancar_status(pedido.id, 'entregue'); // aguardando_pagamento -> entregue
  assert.equal(salto.ok, false);
  assert.equal(salto.erro, 'transicao_invalida');
});

test('webhook Meta: parse e idempotência por message id', () => {
  const a = novoAgente();
  const payload = { entry: [{ changes: [{ value: { messages: [
    { id: 'wamid.1', from: TEL, type: 'text', text: { body: 'quero uma pizza' }, timestamp: '1' },
    { id: 'wamid.2', from: TEL, type: 'text', text: { body: 'grande' }, timestamp: '2' },
  ] } }] }] };
  const primeira = a.processar_webhook_meta(payload);
  assert.equal(primeira.novas.length, 2);
  assert.equal(primeira.novas[0].texto, 'quero uma pizza');
  const repetida = a.processar_webhook_meta(payload); // Meta reenvia webhooks
  assert.equal(repetida.novas.length, 0);
  assert.equal(repetida.duplicadas, 2);
});

test('handoff humano registra e responde', () => {
  const a = novoAgente();
  const r = a.chamar_humano(TEL, 'cliente_pediu');
  assert.equal(r.ok, true);
  assert.equal(a._estado.handoffs.length, 1);
});

test('anti-flood bloqueia acima do limite por minuto', () => {
  const a = novoAgente({ limiteMensagensPorMinuto: 5 });
  for (let i = 0; i < 5; i += 1) assert.equal(a.registrar_mensagem(TEL).bloqueado, false);
  assert.equal(a.registrar_mensagem(TEL).bloqueado, true);
});

test('fora do horário não fecha pedido', () => {
  const a = criarAgente({ catalogo: catalogoExemplo, agora: () => new Date(Date.UTC(2026, 11, 8, 18, 0, 0)) });
  a.adicionar_ao_carrinho(TEL, { itemId: 'brownie' });
  assert.equal(a.fechar_pedido(TEL, { bairro: 'Centro', endereco: 'Rua A, 123', confirmado: true }).erro, 'fora_do_horario');
});

test('remover item recalcula o resumo', () => {
  const a = novoAgente();
  a.adicionar_ao_carrinho(TEL, { itemId: 'refri-2l' });
  a.adicionar_ao_carrinho(TEL, { itemId: 'brownie', adicionais: ['sorvete'] }); // 900+500
  assert.equal(a.resumo_pedido(TEL).subtotalCentavos, 2600);
  assert.equal(a.remover_item(TEL, 0).ok, true);
  assert.equal(a.resumo_pedido(TEL).subtotalCentavos, 1400);
});
