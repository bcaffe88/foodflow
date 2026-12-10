'use strict';
const crypto = require('node:crypto');

// Perfil/configuração por restaurante (tenant) + créditos de atendimento.
// Segredos do cliente (Stripe/OpenAI) são guardados CIFRADOS (AES-256-GCM)
// com chave da plataforma em TENANT_KEYS_ENCRYPTION_KEY (ambiente Railway).
// Nunca logamos nem devolvemos a chave: só dica mascarada (últimos 4) e hash.

const TENANT_ID_RE = /^[a-z0-9][a-z0-9-_]{1,63}$/;
const texto = (v, max) => String(v ?? '').trim().slice(0, max);

function chaveCifra(env = process.env) {
  const bruta = env.TENANT_KEYS_ENCRYPTION_KEY;
  if (bruta) return crypto.createHash('sha256').update(String(bruta)).digest();
  if (env.NODE_ENV === 'production') return null; // produção sem chave: recusa salvar segredo
  return crypto.createHash('sha256').update('foodflow-dev-only-nao-usar-em-producao').digest();
}
function cifrar(segredo, env) {
  const chave = chaveCifra(env);
  if (!chave) return null;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', chave, iv);
  const dados = Buffer.concat([cipher.update(segredo, 'utf8'), cipher.final()]);
  return { alg: 'aes-256-gcm', iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'),
    dados: dados.toString('base64'),
    dica: `••••${segredo.slice(-4)}`,
    hash: crypto.createHash('sha256').update(segredo).digest('hex').slice(0, 16) };
}
function decifrar(registro, env) {
  if (!registro?.dados) return null;
  const chave = chaveCifra(env);
  if (!chave) return null;
  try {
    const decipher = crypto.createDecipheriv('aes-256-gcm', chave, Buffer.from(registro.iv, 'base64'));
    decipher.setAuthTag(Buffer.from(registro.tag, 'base64'));
    return Buffer.concat([decipher.update(Buffer.from(registro.dados, 'base64')), decipher.final()]).toString('utf8');
  } catch { return null; }
}

function perfilPadrao(tenantId, catalogo, creditosIniciais) {
  return {
    tenantId,
    nome: catalogo?.nome || tenantId,
    horario: catalogo?.horario || { abre: 18, fecha: 23 },
    tom: 'amigável, direto e prestativo',
    regras: '',
    creditos: creditosIniciais,
    custoPorMensagem: 1,
    segredos: {}, // stripe | stripeWebhook | openai -> registro cifrado
    extratoCreditos: creditosIniciais > 0
      ? [{ tipo: 'credito_inicial', quantidade: creditosIniciais, saldoApos: creditosIniciais, em: new Date().toISOString() }] : [],
    atualizadoEm: new Date().toISOString(),
  };
}

function criarTenants({ persistencia = null, catalogo = null, env = process.env } = {}) {
  const creditosIniciais = Math.max(0, Number(env.FOODFLOW_CREDITOS_INICIAIS ?? 50) || 0);
  const cache = new Map();
  let fila = Promise.resolve();
  const persistir = (perfil) => {
    if (!persistencia?.salvarTenant) return Promise.resolve();
    fila = fila.then(() => persistencia.salvarTenant(structuredClone(perfil))).catch((e) => console.error('tenant persistencia:', e.message));
    return fila;
  };

  async function obter(tenantId) {
    if (!TENANT_ID_RE.test(String(tenantId || ''))) return null;
    if (cache.has(tenantId)) return cache.get(tenantId);
    let perfil = persistencia?.carregarTenant ? await persistencia.carregarTenant(tenantId).catch(() => null) : null;
    if (!perfil) {
      perfil = perfilPadrao(tenantId, tenantId === catalogo?.tenantId ? catalogo : null, creditosIniciais);
      await persistir(perfil);
    }
    cache.set(tenantId, perfil);
    return perfil;
  }

  const visaoPublica = (p) => ({
    tenantId: p.tenantId, nome: p.nome, horario: p.horario, tom: p.tom, regras: p.regras,
    creditos: p.creditos, custoPorMensagem: p.custoPorMensagem,
    stripeConfigurada: Boolean(p.segredos.stripe), stripeDica: p.segredos.stripe?.dica || null,
    stripeWebhookConfigurado: Boolean(p.segredos.stripeWebhook),
    openaiConfigurada: Boolean(p.segredos.openai), openaiDica: p.segredos.openai?.dica || null,
    atualizadoEm: p.atualizadoEm,
  });

  async function atualizarConfiguracao(tenantId, dados = {}) {
    const perfil = await obter(tenantId);
    if (!perfil) return { ok: false, erro: 'tenant_invalido' };
    if (dados.nome !== undefined) {
      const nome = texto(dados.nome, 80);
      if (nome.length < 2) return { ok: false, erro: 'nome_invalido' };
      perfil.nome = nome;
    }
    if (dados.tom !== undefined) perfil.tom = texto(dados.tom, 200) || perfil.tom;
    if (dados.regras !== undefined) perfil.regras = texto(dados.regras, 2000);
    if (dados.horario !== undefined) {
      const abre = Number(dados.horario?.abre); const fecha = Number(dados.horario?.fecha);
      if (![abre, fecha].every((h) => Number.isInteger(h) && h >= 0 && h <= 23)) return { ok: false, erro: 'horario_invalido' };
      perfil.horario = { abre, fecha };
    }
    const segredos = [
      ['stripe', dados.stripeSecretKey, /^(sk|rk)_(test|live)_[A-Za-z0-9_]{8,}$/, 'stripe_key_invalida'],
      ['stripeWebhook', dados.stripeWebhookSecret, /^whsec_[A-Za-z0-9_]{8,}$/, 'stripe_webhook_secret_invalido'],
      ['openai', dados.openaiApiKey, /^sk-[A-Za-z0-9_-]{8,}$/, 'openai_key_invalida'],
    ];
    for (const [campo, valor, re, erro] of segredos) {
      if (valor === undefined || valor === '') continue;
      if (valor === null) { delete perfil.segredos[campo]; continue; } // remover chave
      const v = String(valor).trim();
      if (v.length > 512 || !re.test(v)) return { ok: false, erro };
      const cifrado = cifrar(v, env);
      if (!cifrado) return { ok: false, erro: 'cifra_nao_configurada',
        aviso: 'Defina TENANT_KEYS_ENCRYPTION_KEY nas variáveis da Railway para guardar chaves de clientes.' };
      perfil.segredos[campo] = cifrado;
    }
    perfil.atualizadoEm = new Date().toISOString();
    await persistir(perfil);
    return { ok: true, configuracao: visaoPublica(perfil) };
  }

  async function segredo(tenantId, campo) {
    const perfil = await obter(tenantId);
    return perfil ? decifrar(perfil.segredos[campo], env) : null;
  }

  // Débito de créditos por atendimento. Chave OpenAI própria => não debita.
  async function debitarCredito(tenantId, { quantidade, motivo = 'mensagem_whatsapp' } = {}) {
    const perfil = await obter(tenantId);
    if (!perfil) return { ok: false, erro: 'tenant_invalido' };
    if (perfil.segredos.openai) {
      return { ok: true, fonte: 'chave_openai_propria', debitado: 0, saldo: perfil.creditos };
    }
    const custo = quantidade === undefined ? perfil.custoPorMensagem : Number(quantidade);
    if (!Number.isInteger(custo) || custo < 1 || custo > 1000) return { ok: false, erro: 'quantidade_invalida' };
    if (perfil.creditos < custo) {
      return { ok: false, erro: 'creditos_insuficientes', saldo: perfil.creditos,
        mensagem: `Os créditos de atendimento do ${perfil.nome} acabaram. Recarregue para o agente voltar a responder automaticamente.` };
    }
    perfil.creditos -= custo;
    perfil.extratoCreditos.push({ tipo: 'debito', quantidade: -custo, motivo, saldoApos: perfil.creditos, em: new Date().toISOString() });
    perfil.extratoCreditos = perfil.extratoCreditos.slice(-200);
    await persistir(perfil);
    return { ok: true, fonte: 'creditos_foodflow', debitado: custo, saldo: perfil.creditos };
  }

  async function recarregarCreditos(tenantId, { quantidade, motivo = 'recarga_manual' } = {}) {
    const perfil = await obter(tenantId);
    if (!perfil) return { ok: false, erro: 'tenant_invalido' };
    const q = Number(quantidade);
    if (!Number.isInteger(q) || q < 1 || q > 1_000_000) return { ok: false, erro: 'quantidade_invalida' };
    perfil.creditos += q;
    perfil.extratoCreditos.push({ tipo: 'recarga', quantidade: q, motivo: texto(motivo, 80), saldoApos: perfil.creditos, em: new Date().toISOString() });
    perfil.extratoCreditos = perfil.extratoCreditos.slice(-200);
    await persistir(perfil);
    return { ok: true, saldo: perfil.creditos };
  }

  // System prompt dinâmico: o agente sabe para QUAL restaurante atende.
  function gerarPrompt(perfil, catalogoTenant) {
    const itens = (catalogoTenant?.itens || []).filter((i) => i.disponivel)
      .map((i) => `- ${i.nome}: ${i.tamanhos.map((t) => `${t.nome} R$ ${(t.precoCentavos / 100).toFixed(2).replace('.', ',')}`).join(' | ')}`)
      .join('\n');
    const bairros = Object.keys(catalogoTenant?.taxasEntrega || {}).join(', ');
    return [
      `Você é o atendente virtual do restaurante "${perfil.nome}" (tenant_id: ${perfil.tenantId}) no WhatsApp.`,
      `Atenda SOMENTE em nome do ${perfil.nome}; nunca mencione outro restaurante nem a plataforma FoodFlow.`,
      `Tom de voz: ${perfil.tom}. Horário de funcionamento: das ${perfil.horario.abre}h às ${perfil.horario.fecha}h.`,
      perfil.regras ? `Regras do restaurante: ${perfil.regras}` : '',
      itens ? `Cardápio disponível:\n${itens}` : 'Cardápio: consulte pelas ferramentas antes de oferecer qualquer item.',
      bairros ? `Bairros atendidos na entrega: ${bairros}.` : '',
      'Preços e total SEMPRE vêm das ferramentas/catálogo; nunca invente preço, item, prazo ou desconto.',
      'Monte o pedido, mostre o resumo com total e só feche após confirmação explícita do cliente.',
      'Se não souber responder ou o cliente pedir, chame um atendente humano.',
    ].filter(Boolean).join('\n');
  }

  return { obter, visaoPublica, atualizarConfiguracao, segredo, debitarCredito, recarregarCreditos, gerarPrompt,
    flush: () => fila };
}

module.exports = { criarTenants, cifrar, decifrar, TENANT_ID_RE };
