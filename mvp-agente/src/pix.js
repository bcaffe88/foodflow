'use strict';
// Interface de provedor Pix. O mock NÃO cobra ninguém: gera um código fictício.
// Provedor real (PSP/banco) deve implementar a mesma interface:
//   criarCobranca({ pedidoId, valorCentavos, descricao }) -> { txid, copiaECola, expiraEm }
//   (e o webhook do provedor chama agente.confirmar_pagamento(pedidoId))
function criarPixMock() {
  let seq = 0;
  return {
    nome: 'mock',
    criarCobranca({ pedidoId, valorCentavos }) {
      seq += 1;
      const txid = `MOCK${String(seq).padStart(6, '0')}${pedidoId}`;
      return {
        txid,
        copiaECola: `00020126MOCK-PIX-NAO-PAGAVEL-${txid}-${valorCentavos}`,
        valorCentavos,
        expiraEm: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
        mock: true,
      };
    },
  };
}
module.exports = { criarPixMock };
