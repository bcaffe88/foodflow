'use strict';
// Adaptador n8n: envia eventos para N8N_WEBHOOK_URL (ambiente).
// Sem URL => no-op registrado. Falha nunca bloqueia o pedido.
function criarN8n({ webhookUrl = process.env.N8N_WEBHOOK_URL, fetchImpl = globalThis.fetch,
  tentativas = 3, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  const modo = webhookUrl ? 'real' : 'mock';
  async function enviarEvento(tipo, dados = {}) {
    const payload = { tipo, em: new Date().toISOString(), dados };
    if (!webhookUrl) return { ok: true, mock: true, enviado: false, aviso: 'N8N_WEBHOOK_URL nao configurada' };
    let ultimoErro = null;
    for (let i = 1; i <= tentativas; i += 1) {
      try {
        const resp = await fetchImpl(webhookUrl, { method: 'POST',
          headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        if (resp.ok) return { ok: true, mock: false, enviado: true, tentativas: i, status: resp.status };
        ultimoErro = `http_${resp.status}`;
      } catch (e) { ultimoErro = e.message; }
      if (i < tentativas) await sleep(200 * i);
    }
    return { ok: false, mock: false, enviado: false, tentativas, erro: ultimoErro };
  }
  return { modo, enviarEvento };
}
module.exports = { criarN8n };
