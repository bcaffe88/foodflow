'use strict';
const crypto = require('node:crypto');

// Adaptador Stripe. Sem STRIPE_SECRET_KEY => mock (nenhuma cobrança).
// A chave vem SOMENTE do ambiente; nunca hardcode segredo aqui.
function criarStripe({ secretKey = process.env.STRIPE_SECRET_KEY, webhookSecret = process.env.STRIPE_WEBHOOK_SECRET,
  fetchImpl = globalThis.fetch, baseUrl = process.env.PUBLIC_BASE_URL || 'http://localhost:3000' } = {}) {
  const modo = secretKey ? 'real' : 'mock';

  async function criarSessaoPagamento({ pedidoId, valorCentavos, descricao, tenantId = null, tipo = 'pedido' }) {
    if (!secretKey) {
      return { ok: true, mock: true, provedor: 'stripe-mock', sessionId: `cs_mock_${pedidoId}`,
        url: `${baseUrl}/pagamento/mock/${pedidoId}`, valorCentavos,
        aviso: 'STRIPE_SECRET_KEY nao configurada: sessao ficticia, nenhuma cobranca.' };
    }
    const params = new URLSearchParams({
      mode: 'payment',
      success_url: `${baseUrl}/obrigado?pedido=${encodeURIComponent(pedidoId)}`,
      cancel_url: `${baseUrl}/cancelado?pedido=${encodeURIComponent(pedidoId)}`,
      client_reference_id: pedidoId,
      'metadata[pedidoId]': pedidoId,
      'metadata[tipo]': tipo,
      ...(tenantId ? { 'metadata[tenantId]': tenantId } : {}),
      'payment_method_types[0]': 'pix',
      'payment_method_types[1]': 'card',
      'line_items[0][quantity]': '1',
      'line_items[0][price_data][currency]': 'brl',
      'line_items[0][price_data][unit_amount]': String(valorCentavos),
      'line_items[0][price_data][product_data][name]': descricao || `Pedido ${pedidoId}`,
    });
    const resp = await fetchImpl('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${secretKey}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) return { ok: false, erro: 'stripe_erro', status: resp.status, detalhe: data?.error?.message || null };
    return { ok: true, mock: false, provedor: 'stripe', sessionId: data.id, url: data.url, valorCentavos };
  }

  // Assinatura do FoodFlow (plataforma): usa a chave do AMBIENTE, nunca a do tenant.
  async function criarSessaoAssinatura({ tenantId, priceId = process.env.STRIPE_PRICE_ID_ASSINATURA, valorCentavos } = {}) {
    if (!secretKey) return { ok: true, mock: true, provedor: 'stripe-mock', sessionId: `cs_mock_assinatura_${tenantId}`,
      url: `${baseUrl}/assinatura/mock/${tenantId}`, aviso: 'STRIPE_SECRET_KEY da plataforma nao configurada: nenhuma cobranca.' };
    if (!priceId && !valorCentavos) return { ok: false, erro: 'preco_assinatura_nao_configurado',
      aviso: 'Defina STRIPE_PRICE_ID_ASSINATURA nas variaveis da plataforma.' };
    const params = new URLSearchParams({ mode: 'subscription',
      success_url: `${baseUrl}/obrigado?assinatura=${encodeURIComponent(tenantId)}`,
      cancel_url: `${baseUrl}/cancelado?assinatura=${encodeURIComponent(tenantId)}`,
      client_reference_id: tenantId, 'metadata[tipo]': 'assinatura', 'metadata[tenantId]': tenantId,
      'line_items[0][quantity]': '1' });
    if (priceId) params.set('line_items[0][price]', priceId);
    else { params.set('line_items[0][price_data][currency]', 'brl');
      params.set('line_items[0][price_data][unit_amount]', String(valorCentavos));
      params.set('line_items[0][price_data][recurring][interval]', 'month');
      params.set('line_items[0][price_data][product_data][name]', 'Assinatura FoodFlow'); }
    const resp = await fetchImpl('https://api.stripe.com/v1/checkout/sessions', { method: 'POST',
      headers: { Authorization: `Bearer ${secretKey}`, 'Content-Type': 'application/x-www-form-urlencoded' }, body: params.toString() });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) return { ok: false, erro: 'stripe_erro', status: resp.status, detalhe: data?.error?.message || null };
    return { ok: true, mock: false, provedor: 'stripe', sessionId: data.id, url: data.url };
  }

  // Verifica assinatura do webhook Stripe (t=...,v1=...). Sem segredo: recusa.
  function verificarAssinatura(rawBody, signatureHeader, agoraSeg = Math.floor(Date.now() / 1000)) {
    if (!webhookSecret) return { ok: false, erro: 'webhook_secret_nao_configurado' };
    if (!signatureHeader) return { ok: false, erro: 'assinatura_ausente' };
    const partes = Object.fromEntries(signatureHeader.split(',').map((p) => p.split('=').map((s) => s.trim())));
    const t = Number(partes.t); const v1 = partes.v1;
    if (!t || !v1) return { ok: false, erro: 'assinatura_malformada' };
    if (Math.abs(agoraSeg - t) > 300) return { ok: false, erro: 'assinatura_expirada' };
    const esperado = crypto.createHmac('sha256', webhookSecret).update(`${t}.${rawBody}`).digest('hex');
    const a = Buffer.from(esperado); const b = Buffer.from(v1);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return { ok: false, erro: 'assinatura_invalida' };
    return { ok: true };
  }

  // Extrai pedidoId de evento de pagamento confirmado; null se não for confirmação.
  function pedidoPagoDoEvento(evento) {
    const tipos = ['checkout.session.completed', 'checkout.session.async_payment_succeeded', 'payment_intent.succeeded'];
    if (!tipos.includes(evento?.type)) return null;
    const obj = evento.data?.object || {};
    if (evento.type === 'checkout.session.completed' && obj.payment_status && obj.payment_status !== 'paid') return null;
    return obj.metadata?.pedidoId || obj.client_reference_id || null;
  }

  return { modo, criarSessaoPagamento, criarSessaoAssinatura, verificarAssinatura, pedidoPagoDoEvento,
    temWebhookSecret: Boolean(webhookSecret) };
}
module.exports = { criarStripe };
