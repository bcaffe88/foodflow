'use strict';
const crypto = require('node:crypto');
const { catalogoWilson } = require('./cardapio-wilson');

// Perfil/configuração por restaurante (tenant) + créditos de atendimento.
// Segredos do cliente (Stripe/OpenAI) são guardados CIFRADOS (AES-256-GCM)
// com chave da plataforma em TENANT_KEYS_ENCRYPTION_KEY (ambiente Railway).
// Nunca logamos nem devolvemos a chave: só dica mascarada (últimos 4) e hash.

const TENANT_ID_RE = /^[a-z0-9][a-z0-9-_]{1,63}$/;
const texto = (v, max) => String(v ?? '').trim().slice(0, max);
const slug = (v) => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64);
const hashToken = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');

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
    tokenHash: null, // sha256 do token do restaurante (token em si nunca é guardado)
    catalogo: null, // cardápio próprio do tenant (persistido junto do perfil)
    whatsappPhoneNumberId: null, // phone_number_id da Meta -> resolve o tenant no webhook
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

  // Visão pública NÃO expõe créditos; só rota autenticada pede incluirCreditos.
  const visaoPublica = (p, { incluirCreditos = false } = {}) => ({
    tenantId: p.tenantId, nome: p.nome, horario: p.horario, tom: p.tom, regras: p.regras,
    ...(incluirCreditos ? { creditos: p.creditos } : {}),
    custoPorMensagem: p.custoPorMensagem,
    temToken: Boolean(p.tokenHash),
    whatsappConfigurado: Boolean(p.whatsappPhoneNumberId),
    catalogoItens: p.catalogo?.itens?.length ?? (p.tenantId === catalogo?.tenantId ? catalogo.itens.length : 0),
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
    if (dados.whatsappPhoneNumberId !== undefined) {
      perfil.whatsappPhoneNumberId = texto(dados.whatsappPhoneNumberId, 40).replace(/\D/g, '') || null;
    }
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
    const perfil = await obterExistente(tenantId);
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
    const bairros = Object.entries(catalogoTenant?.taxasEntrega || {})
      .map(([b, t]) => `${b} (R$ ${(t / 100).toFixed(2).replace('.', ',')})`).join(', ');
    const opcoes = (catalogoTenant?.itens || []).filter((i) => i.gruposOpcoes?.length)
      .map((i) => `- ${i.nome}: ${i.gruposOpcoes.map((g) => `${g.nome} [${g.opcoes.map((o) => o.nome).join(', ')}]`).join('; ')}`).join('\n');
    return [
      `Você é o atendente virtual do restaurante "${perfil.nome}" (tenant_id: ${perfil.tenantId}) no WhatsApp.`,
      `Atenda SOMENTE em nome do ${perfil.nome}; nunca mencione outro restaurante nem a plataforma FoodFlow.`,
      `Tom de voz: ${perfil.tom}. Horário de funcionamento: das ${perfil.horario.abre}h às ${perfil.horario.fecha}h.`,
      perfil.regras ? `Regras do restaurante: ${perfil.regras}` : '',
      itens ? `Cardápio disponível:\n${itens}` : 'Cardápio: consulte pelas ferramentas antes de oferecer qualquer item.',
      opcoes ? `Opções de montagem:\n${opcoes}` : '',
      bairros ? `Taxas de entrega por bairro: ${bairros}. Bairro fora da lista: diga que a taxa será confirmada pelo restaurante, nunca invente valor.` : 'Taxa de entrega: será confirmada pelo restaurante; nunca invente valor.',
      catalogoTenant?.pedidoMinimoCentavos ? `Pedido mínimo: R$ ${(catalogoTenant.pedidoMinimoCentavos / 100).toFixed(2).replace('.', ',')}.` : '',
      'Fluxo: entenda o pedido, confirme tamanho/opções, peça nome, endereço e bairro, mostre resumo com subtotal, taxa (se conhecida) e total.',
      'Preços e total SEMPRE vêm das ferramentas/catálogo; nunca invente preço, item, prazo ou desconto.',
      'Monte o pedido, mostre o resumo com total e só feche após confirmação explícita do cliente.',
      'Se não souber responder ou o cliente pedir, chame um atendente humano.',
    ].filter(Boolean).join('\n');
  }


  // Só devolve tenant JÁ cadastrado (não cria). Exceção: o tenant de exemplo
  // semeado, para compatibilidade com o comportamento anterior.
  async function obterExistente(tenantId) {
    if (!TENANT_ID_RE.test(String(tenantId || ''))) return null;
    if (cache.has(tenantId)) return cache.get(tenantId);
    const perfil = persistencia?.carregarTenant
      ? await persistencia.carregarTenant(tenantId).catch(() => null) : null;
    if (perfil) { cache.set(tenantId, perfil); return perfil; }
    if (tenantId === catalogo?.tenantId) return obter(tenantId);
    return null;
  }

  // Cadastro de restaurante novo: gera token próprio, mostrado UMA vez.
  // Guardamos só o hash; perder o token = rotacionar (rota admin/token atual).
  async function cadastrar(dados = {}) {
    const nome = texto(dados.nome, 80);
    if (nome.length < 2) return { ok: false, erro: 'nome_invalido' };
    let tenantId = dados.tenantId ? String(dados.tenantId).trim() : slug(nome);
    if (!TENANT_ID_RE.test(tenantId)) return { ok: false, erro: 'tenant_id_invalido' };
    if (await obterExistente(tenantId)) {
      if (dados.tenantId) return { ok: false, erro: 'tenant_ja_existe', tenantId };
      let n = 2;
      while (await obterExistente(`${tenantId}-${n}`)) n += 1;
      tenantId = `${tenantId}-${n}`;
    }
    const perfil = perfilPadrao(tenantId, null, creditosIniciais);
    perfil.nome = nome;
    if (dados.tom) perfil.tom = texto(dados.tom, 200);
    if (dados.regras) perfil.regras = texto(dados.regras, 2000);
    if (dados.horario) {
      const abre = Number(dados.horario.abre); const fecha = Number(dados.horario.fecha);
      if (![abre, fecha].every((h) => Number.isInteger(h) && h >= 0 && h <= 23)) {
        return { ok: false, erro: 'horario_invalido' };
      }
      perfil.horario = { abre, fecha };
    }
    if (dados.whatsappPhoneNumberId) {
      perfil.whatsappPhoneNumberId = texto(dados.whatsappPhoneNumberId, 40).replace(/\D/g, '') || null;
    }
    if (dados.catalogo) {
      const norm = normalizarCatalogo(perfil, dados.catalogo);
      if (!norm.ok) return norm;
      perfil.catalogo = norm.catalogo;
    }
    const token = `ff_${crypto.randomBytes(32).toString('base64url')}`;
    perfil.tokenHash = hashToken(token);
    cache.set(tenantId, perfil);
    await persistir(perfil);
    return { ok: true, tenantId, token, configuracao: visaoPublica(perfil, { incluirCreditos: true }),
      aviso: 'Guarde o token: ele é mostrado uma única vez e é a chave do restaurante para salvar configurações e cardápio.' };
  }

  async function verificarToken(tenantId, token) {
    if (!token) return false;
    const perfil = await obterExistente(tenantId);
    if (!perfil?.tokenHash) return false;
    const a = Buffer.from(hashToken(token)); const b = Buffer.from(perfil.tokenHash);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }

  async function rotacionarToken(tenantId) {
    const perfil = await obterExistente(tenantId);
    if (!perfil) return { ok: false, erro: 'tenant_invalido' };
    const token = `ff_${crypto.randomBytes(32).toString('base64url')}`;
    perfil.tokenHash = hashToken(token);
    perfil.atualizadoEm = new Date().toISOString();
    await persistir(perfil);
    return { ok: true, tenantId, token, aviso: 'Token novo mostrado uma única vez; o anterior deixou de valer.' };
  }

  async function buscarPorWhatsapp(phoneNumberId) {
    const alvo = String(phoneNumberId || '').replace(/\D/g, '');
    if (!alvo) return null;
    for (const perfil of cache.values()) {
      if (perfil.whatsappPhoneNumberId === alvo) return perfil;
    }
    const todos = persistencia?.listarTenants ? await persistencia.listarTenants().catch(() => []) : [];
    const achado = todos.find((p) => p.whatsappPhoneNumberId === alvo);
    if (achado) cache.set(achado.tenantId, achado);
    return achado || null;
  }

  // ---- Catálogo por tenant ----
  function precoCentavosDe(obj) {
    if (Number.isInteger(obj?.precoCentavos)) return obj.precoCentavos;
    if (typeof obj?.preco === 'number' && Number.isFinite(obj.preco)) return Math.round(obj.preco * 100);
    return null;
  }
  function normalizarCatalogo(perfil, dados = {}) {
    if (!Array.isArray(dados.itens)) return { ok: false, erro: 'itens_obrigatorios' };
    if (dados.itens.length > 500) return { ok: false, erro: 'itens_demais' };
    const itens = []; const ids = new Set();
    for (const bruto of dados.itens) {
      const nome = texto(bruto?.nome, 120);
      if (nome.length < 2) return { ok: false, erro: 'item_sem_nome' };
      const id = slug(bruto.id || nome);
      if (!id || ids.has(id)) return { ok: false, erro: 'item_id_invalido_ou_duplicado', item: nome };
      ids.add(id);
      let tamanhos;
      if (Array.isArray(bruto.tamanhos) && bruto.tamanhos.length) {
        tamanhos = [];
        for (const t of bruto.tamanhos) {
          const preco = precoCentavosDe(t);
          if (!texto(t?.nome, 60) || preco === null || preco < 0 || preco > 10_000_000) {
            return { ok: false, erro: 'tamanho_invalido', item: nome };
          }
          tamanhos.push({ id: slug(t.id || t.nome) || 'unico', nome: texto(t.nome, 60), precoCentavos: preco });
        }
      } else {
        const preco = precoCentavosDe(bruto);
        if (preco === null || preco < 0 || preco > 10_000_000) {
          return { ok: false, erro: 'preco_invalido', item: nome,
            aviso: 'Informe precoCentavos (inteiro) ou preco em reais, ou tamanhos[].' };
        }
        tamanhos = [{ id: 'unico', nome: texto(bruto.tamanhoNome, 60) || 'Unidade', precoCentavos: preco }];
      }
      const adicionais = [];
      for (const a of bruto.adicionais || []) {
        const preco = precoCentavosDe(a);
        if (!texto(a?.nome, 60) || preco === null || preco < 0) return { ok: false, erro: 'adicional_invalido', item: nome };
        adicionais.push({ id: slug(a.id || a.nome), nome: texto(a.nome, 60), precoCentavos: preco });
      }
      const gruposOpcoes = [];
      for (const g of bruto.gruposOpcoes || []) {
        const opcoes = [];
        for (const o of g.opcoes || []) {
          const precosPorTamanho = o.precosPorTamanho
            ? Object.fromEntries(Object.entries(o.precosPorTamanho).map(([k, v]) => [slug(k), Math.round(Number(v))])) : undefined;
          opcoes.push({ id: slug(o.id || o.nome), nome: texto(o.nome, 80),
            precoCentavos: precoCentavosDe(o) ?? 0, ...(precosPorTamanho ? { precosPorTamanho } : {}) });
        }
        gruposOpcoes.push({ id: slug(g.id || g.nome), nome: texto(g.nome, 60), min: g.min || 0,
          max: g.max ?? 99, ...(g.maxPorTamanho ? { maxPorTamanho: g.maxPorTamanho } : {}),
          ...(g.regra ? { regra: g.regra } : {}), opcoes });
      }
      itens.push({ id, categoriaId: slug(bruto.categoriaId || bruto.categoria || 'geral') || 'geral',
        nome, descricao: texto(bruto.descricao, 300), disponivel: bruto.disponivel !== false,
        ...(bruto.imagem ? { imagem: texto(bruto.imagem, 500) } : {}),
        tamanhos, adicionais, ...(gruposOpcoes.length ? { gruposOpcoes } : {}) });
    }
    const categoriasMap = new Map();
    for (const c of dados.categorias || []) {
      const id = slug(c?.id || c?.nome); if (id) categoriasMap.set(id, texto(c.nome, 60) || id);
    }
    for (const i of itens) if (!categoriasMap.has(i.categoriaId)) categoriasMap.set(i.categoriaId, i.categoriaId);
    const taxasEntrega = {};
    const taxasBrutas = dados.taxasEntrega ?? perfil.catalogo?.taxasEntrega ?? {};
    for (const [bairro, taxa] of Object.entries(taxasBrutas)) {
      const v = Number(taxa);
      if (!Number.isInteger(v) || v < 0 || v > 1_000_000) return { ok: false, erro: 'taxa_entrega_invalida', bairro };
      taxasEntrega[slug(bairro).replace(/-/g, ' ')] = v;
    }
    let horario = dados.horario ?? perfil.catalogo?.horario ?? perfil.horario;
    if (horario) {
      const abre = Number(horario.abre); const fecha = Number(horario.fecha);
      if (![abre, fecha].every((h) => Number.isInteger(h) && h >= 0 && h <= 23)) return { ok: false, erro: 'horario_invalido' };
      horario = { abre, fecha };
    }
    return { ok: true, catalogo: {
      tenantId: perfil.tenantId, nome: texto(dados.nome, 80) || perfil.nome, horario,
      categorias: [...categoriasMap].map(([id, nome]) => ({ id, nome })),
      itens, taxasEntrega,
    } };
  }

  async function obterCatalogo(tenantId) {
    const perfil = await obterExistente(tenantId);
    if (!perfil) return null;
    if (tenantId === 'wilson-pizza' && ((perfil.catalogo?.itens?.length || 0) > 20 || perfil.nome === 'Wilson Pizzas Forno a Lenha')) return catalogoWilson; // importado iFood -> versão com opções
    if (perfil.catalogo) return perfil.catalogo;
    return tenantId === catalogo?.tenantId ? catalogo : null;
  }

  async function salvarCatalogo(tenantId, dados = {}) {
    const perfil = await obterExistente(tenantId);
    if (!perfil) return { ok: false, erro: 'tenant_invalido' };
    const norm = normalizarCatalogo(perfil, dados);
    if (!norm.ok) return norm;
    perfil.catalogo = norm.catalogo;
    if (dados.nome) perfil.nome = norm.catalogo.nome;
    perfil.atualizadoEm = new Date().toISOString();
    await persistir(perfil);
    return { ok: true, catalogo: perfil.catalogo };
  }

  async function adicionarItem(tenantId, item = {}) {
    const perfil = await obterExistente(tenantId);
    if (!perfil) return { ok: false, erro: 'tenant_invalido' };
    const atual = perfil.catalogo || { itens: [], categorias: [], taxasEntrega: {} };
    const id = slug(item.id || item.nome);
    const itens = atual.itens.filter((i) => i.id !== id);
    itens.push(item);
    return salvarCatalogo(tenantId, { ...atual, itens });
  }

  async function removerItem(tenantId, itemId) {
    const perfil = await obterExistente(tenantId);
    if (!perfil?.catalogo) return { ok: false, erro: 'catalogo_nao_cadastrado' };
    const itens = perfil.catalogo.itens.filter((i) => i.id !== itemId);
    if (itens.length === perfil.catalogo.itens.length) return { ok: false, erro: 'item_nao_encontrado' };
    return salvarCatalogo(tenantId, { ...perfil.catalogo, itens });
  }

  return { obter, obterExistente, cadastrar, verificarToken, rotacionarToken, buscarPorWhatsapp,
    obterCatalogo, salvarCatalogo, adicionarItem, removerItem,
    visaoPublica, atualizarConfiguracao, segredo, debitarCredito, recarregarCreditos, gerarPrompt,
    flush: () => fila };
}

module.exports = { criarTenants, cifrar, decifrar, TENANT_ID_RE };
