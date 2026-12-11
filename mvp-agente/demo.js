'use strict';
// Demo local: simula uma conversa de pedido sem WhatsApp nem Pix reais.
const { criarAgente } = require('./src/agente');
const { catalogoExemplo } = require('./src/catalogo');

const agente = criarAgente({ catalogo: catalogoExemplo, agora: () => new Date(2026, 11, 8, 19, 30) });
const tel = '5587999990000';
console.log(JSON.stringify(agente.listar_categoria('pizzas'), null, 2));
agente.adicionar_ao_carrinho(tel, { itemId: 'pizza-calabresa', tamanhoId: 'grande', adicionais: ['borda-catupiry'] });
agente.adicionar_ao_carrinho(tel, { itemId: 'refri-2l' });
console.log('Resumo:', JSON.stringify(agente.resumo_pedido(tel, 'Centro'), null, 2));
const fechado = agente.fechar_pedido(tel, { bairro: 'Centro', endereco: 'Rua Exemplo, 123', confirmado: true });
console.log('Pedido:', fechado.pedido.id, fechado.pedido.status, 'totalCentavos:', fechado.pedido.totalCentavos);
console.log('Pix (mock):', agente.gerar_pix(fechado.pedido.id).pix.copiaECola);
agente.confirmar_pagamento(fechado.pedido.id);
console.log('Status após pagamento:', agente.consultar_status(fechado.pedido.id).status);
