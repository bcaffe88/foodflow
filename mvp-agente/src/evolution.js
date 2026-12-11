'use strict';
// Conexão WhatsApp por QR Code via Evolution API (uma instância por restaurante).
// Sem EVOLUTION_API_URL/EVOLUTION_API_KEY no ambiente, fica "pendente" e nada quebra:
// nenhuma credencial é inventada aqui.
function criarEvolution({ apiUrl, apiKey, fetchImpl = globalThis.fetch, baseUrl, webhookToken } = {}) {
  const url = String(apiUrl || '').replace(/\/+$/, '');
  const configurado = Boolean(url && apiKey);
  const instanciaDe = (tenantId) => `foodflow-${tenantId}`;
  const pendente = { ok: false, configurado: false, erro: 'evolution_nao_configurada',
    aviso: 'Defina EVOLUTION_API_URL e EVOLUTION_API_KEY nas variáveis da Railway (projeto Evolution api) para liberar o QR Code.' };

  async function chamar(caminho, { metodo = 'GET', corpo } = {}) {
    if (!configurado) return pendente;
    try {
      const r = await fetchImpl(url + caminho, { method: metodo,
        headers: { apikey: apiKey, 'Content-Type': 'application/json' },
        ...(corpo ? { body: JSON.stringify(corpo) } : {}) });
      const dados = await r.json().catch(() => ({}));
      return { statusHttp: r.status, dados };
    } catch (e) {
      return { ok: false, configurado: true, erro: 'evolution_indisponivel', detalhe: e.message };
    }
  }

  // Cria a instância do restaurante (se já existir, a Evolution responde erro e seguimos).
  async function garantirInstancia(tenantId) {
    if (!configurado) return pendente;
    const instancia = instanciaDe(tenantId);
    const webhookUrl = baseUrl ? `${String(baseUrl).replace(/\/+$/, '')}/webhooks/evolution/${tenantId}` : null;
    const r = await chamar('/instance/create', { metodo: 'POST', corpo: {
      instanceName: instancia, qrcode: true, integration: 'WHATSAPP-BAILEYS',
      ...(webhookUrl ? { webhook: { url: webhookUrl, enabled: true,
        events: ['MESSAGES_UPSERT', 'CONNECTION_UPDATE'],
        ...(webhookToken ? { headers: { 'x-foodflow-webhook-token': webhookToken } } : {}) } } : {}),
    } });
    if (r.erro) return r;
    return { ok: true, configurado: true, instancia, criada: r.statusHttp < 300,
      qrBase64: extrairQr(r.dados) };
  }

  const extrairQr = (d) => {
    const bruto = d?.qrcode?.base64 || d?.base64 || d?.qr || null;
    if (!bruto) return null;
    return String(bruto).startsWith('data:') ? bruto : `data:image/png;base64,${bruto}`;
  };

  // QR para escanear (cria a instância antes, se preciso).
  async function conectar(tenantId) {
    const g = await garantirInstancia(tenantId);
    if (!g.ok) return g;
    if (g.qrBase64) return { ...g, estado: 'aguardando_qr' };
    const r = await chamar(`/instance/connect/${encodeURIComponent(g.instancia)}`);
    if (r.erro) return r;
    const qrBase64 = extrairQr(r.dados);
    return { ok: true, configurado: true, instancia: g.instancia,
      estado: qrBase64 ? 'aguardando_qr' : 'conectado_ou_sem_qr', qrBase64,
      pairingCode: r.dados?.pairingCode || null };
  }

  async function estado(tenantId) {
    if (!configurado) return { ...pendente, estado: 'pendente_configuracao' };
    const instancia = instanciaDe(tenantId);
    const r = await chamar(`/instance/connectionState/${encodeURIComponent(instancia)}`);
    if (r.erro) return { ...r, estado: 'indisponivel' };
    const bruto = r.dados?.instance?.state || r.dados?.state || null;
    const mapa = { open: 'conectado', connecting: 'conectando', close: 'desconectado' };
    return { ok: true, configurado: true, instancia,
      estado: mapa[bruto] || (r.statusHttp === 404 ? 'nao_criado' : 'desconhecido') };
  }

  async function enviarTexto(tenantId, telefone, texto) {
    if (!configurado) return pendente;
    const r = await chamar(`/message/sendText/${encodeURIComponent(instanciaDe(tenantId))}`,
      { metodo: 'POST', corpo: { number: String(telefone).replace(/\D/g, ''), text: texto } });
    if (r.erro) return r;
    return { ok: r.statusHttp < 300, configurado: true, statusHttp: r.statusHttp };
  }

  return { configurado, instanciaDe, garantirInstancia, conectar, estado, enviarTexto };
}

// Extrai mensagens de texto do webhook da Evolution (messages.upsert).
// Ignora mensagens próprias, grupos e status: só cliente falando com o restaurante.
function mensagensEvolution(payload) {
  const evento = String(payload?.event || '').toLowerCase().replace(/_/g, '.');
  if (evento && evento !== 'messages.upsert') return [];
  const itens = Array.isArray(payload?.data) ? payload.data : [payload?.data].filter(Boolean);
  const novas = [];
  for (const item of itens) {
    const chave = item?.key || {};
    const jid = String(chave.remoteJid || '');
    if (chave.fromMe || !jid.endsWith('@s.whatsapp.net')) continue;
    const texto = item.message?.conversation
      || item.message?.extendedTextMessage?.text
      || item.message?.imageMessage?.caption || null;
    if (!texto) continue;
    novas.push({ id: chave.id || null, telefone: jid.split('@')[0],
      tipo: 'text', texto, timestamp: item.messageTimestamp || null });
  }
  return novas;
}

module.exports = { criarEvolution, mensagensEvolution };
