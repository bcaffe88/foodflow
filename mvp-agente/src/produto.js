'use strict';
// Modelo profissional de produto/catálogo do FoodFlow.
// Um produto tem categoria, descrição, foto, preço (ou tamanhos/variações),
// grupos de opções com min/max e adicionais, disponibilidade, ordem e destaque.
// Toda entrada do restaurante passa por normalizarCatalogo: validação clara
// em pt-BR, com erros por campo — nada genérico ou inventado é preenchido.

const texto = (v, max) => String(v ?? '').trim().slice(0, max);
const slug = (v) => String(v ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64);
const inteiro = (v, min, max) => (Number.isInteger(Number(v)) && Number(v) >= min && Number(v) <= max ? Number(v) : null);

function precoCentavosDe(obj) {
  if (Number.isInteger(obj?.precoCentavos)) return obj.precoCentavos;
  if (typeof obj?.preco === 'number' && Number.isFinite(obj.preco)) return Math.round(obj.preco * 100);
  if (typeof obj?.preco === 'string' && obj.preco.trim()) {
    const n = Number(obj.preco.replace(/[R$\s.]/g, '').replace(',', '.'));
    if (Number.isFinite(n)) return Math.round(n * 100);
  }
  return null;
}
function fotoValida(v) {
  const url = texto(v, 600);
  if (!url) return '';
  try { const u = new URL(url); return ['http:', 'https:'].includes(u.protocol) ? url : null; }
  catch { return null; }
}

function normalizarCatalogo(perfil, dados = {}) {
  const erros = [];
  const erro = (campo, mensagem, item) => erros.push({ campo, mensagem, ...(item ? { item } : {}) });
  if (!Array.isArray(dados.itens)) return { ok: false, erro: 'itens_obrigatorios',
    erros: [{ campo: 'itens', mensagem: 'Informe a lista de itens do cardápio.' }] };
  if (dados.itens.length > 1000) return { ok: false, erro: 'itens_demais',
    erros: [{ campo: 'itens', mensagem: 'Máximo de 1000 itens por cardápio.' }] };

  // Categorias: ordem, descrição e ativa/inativa preservadas.
  const categoriasMap = new Map();
  (dados.categorias || []).forEach((c, idx) => {
    const nome = texto(c?.nome, 60); const id = slug(c?.id || nome);
    if (!id || !nome) { erro('categorias', `Categoria ${idx + 1}: informe o nome.`); return; }
    if (categoriasMap.has(id)) { erro('categorias', `Categoria duplicada: ${nome}.`); return; }
    categoriasMap.set(id, { id, nome, descricao: texto(c.descricao, 200),
      ordem: inteiro(c.ordem, 0, 9999) ?? idx, ativa: c.ativa !== false });
  });

  const itens = []; const ids = new Set(); const skus = new Set();
  dados.itens.forEach((bruto, idx) => {
    const nome = texto(bruto?.nome, 120);
    if (nome.length < 2) { erro('nome', `Item ${idx + 1}: informe um nome com pelo menos 2 letras.`); return; }
    const id = slug(bruto.id || nome);
    if (!id) { erro('id', 'Não foi possível gerar o código do item a partir do nome.', nome); return; }
    if (ids.has(id)) { erro('id', `Já existe outro item com o código "${id}". Mude o nome ou o código.`, nome); return; }
    ids.add(id);
    const sku = texto(bruto.sku, 40);
    if (sku && skus.has(sku.toLowerCase())) { erro('sku', `SKU duplicado: ${sku}.`, nome); return; }
    if (sku) skus.add(sku.toLowerCase());
    const foto = fotoValida(bruto.imagem ?? bruto.foto);
    if (foto === null) { erro('imagem', 'A foto deve ser um link http(s) válido.', nome); return; }

    // Tamanhos/variações (ou preço único).
    const fonteTamanhos = Array.isArray(bruto.tamanhos) && bruto.tamanhos.length ? bruto.tamanhos
      : Array.isArray(bruto.variacoes) && bruto.variacoes.length ? bruto.variacoes : null;
    const tamanhos = []; const tamIds = new Set();
    const listaTam = fonteTamanhos || [{ nome: bruto.tamanhoNome || 'Unidade', precoCentavos: bruto.precoCentavos, preco: bruto.preco }];
    listaTam.forEach((t, ti) => {
      const tNome = texto(t?.nome, 60); const preco = precoCentavosDe(t);
      if (!tNome) { erro('tamanhos', `Variação ${ti + 1}: informe o nome (ex.: Grande).`, nome); return; }
      if (preco === null || preco < 0 || preco > 10_000_000) {
        erro('preco', `Informe um preço válido para "${tNome}" (ex.: 49,90).`, nome); return; }
      const tId = slug(t.id || tNome) || 'unico';
      if (tamIds.has(tId)) { erro('tamanhos', `Variação duplicada: ${tNome}.`, nome); return; }
      tamIds.add(tId);
      const original = precoCentavosDe({ precoCentavos: t.precoOriginalCentavos, preco: t.precoOriginal });
      tamanhos.push({ id: tId, nome: tNome, descricao: texto(t.descricao, 160), precoCentavos: preco,
        ...(original && original > preco ? { precoOriginalCentavos: original } : {}),
        disponivel: t.disponivel !== false, ordem: inteiro(t.ordem, 0, 9999) ?? ti });
    });
    if (!tamanhos.length) return;
    if (tamanhos.every((t) => t.precoCentavos === 0) && !(bruto.gruposOpcoes || []).some((g) => (g.opcoes || []).length)) {
      erro('preco', 'O preço não pode ser zero sem opções que definam o valor (como sabores).', nome); return;
    }

    // Adicionais simples (checkbox, sem limite) — validados e sem duplicar.
    const adicionais = []; const adIds = new Set();
    for (const a of bruto.adicionais || []) {
      const aNome = texto(a?.nome, 60); const preco = precoCentavosDe(a);
      if (!aNome || preco === null || preco < 0 || preco > 10_000_000) {
        erro('adicionais', 'Cada adicional precisa de nome e preço válido (pode ser 0).', nome); return; }
      const aId = slug(a.id || aNome);
      if (!aId || adIds.has(aId)) { erro('adicionais', `Adicional duplicado: ${aNome}.`, nome); return; }
      adIds.add(aId);
      adicionais.push({ id: aId, nome: aNome, descricao: texto(a.descricao, 160),
        precoCentavos: preco, disponivel: a.disponivel !== false });
    }

    // Grupos de opções com min/max (obrigatório, fracionado, por tamanho).
    const gruposOpcoes = []; const grupoIds = new Set();
    for (const g of bruto.gruposOpcoes || []) {
      const gNome = texto(g?.nome, 60);
      if (!gNome) { erro('gruposOpcoes', 'Cada grupo de opções precisa de nome (ex.: Sabores, Borda).', nome); return; }
      const gId = slug(g.id || gNome);
      if (!gId || grupoIds.has(gId)) { erro('gruposOpcoes', `Grupo duplicado: ${gNome}.`, nome); return; }
      grupoIds.add(gId);
      const opcoes = []; const opIds = new Set();
      for (const o of g.opcoes || []) {
        const oNome = texto(o?.nome, 80);
        if (!oNome) { erro('opcoes', `Grupo "${gNome}": opção sem nome.`, nome); return; }
        const oId = slug(o.id || oNome);
        if (!oId || opIds.has(oId)) { erro('opcoes', `Grupo "${gNome}": opção duplicada "${oNome}".`, nome); return; }
        opIds.add(oId);
        let precosPorTamanho;
        if (o.precosPorTamanho && typeof o.precosPorTamanho === 'object') {
          precosPorTamanho = {};
          for (const [k, v] of Object.entries(o.precosPorTamanho)) {
            const cent = Number.isInteger(v) ? v : precoCentavosDe({ preco: v });
            if (cent === null || cent < 0 || cent > 10_000_000) {
              erro('opcoes', `Grupo "${gNome}", opção "${oNome}": preço inválido para o tamanho "${k}".`, nome); return; }
            precosPorTamanho[slug(k)] = cent;
          }
          for (const t of tamanhos) if (precosPorTamanho[t.id] === undefined && o.disponivel !== false) {
            erro('opcoes', `Grupo "${gNome}", opção "${oNome}": falta o preço do tamanho "${t.nome}".`, nome); return; }
        }
        const preco = precoCentavosDe(o) ?? 0;
        if (preco < 0 || preco > 10_000_000) { erro('opcoes', `Grupo "${gNome}", opção "${oNome}": preço inválido.`, nome); return; }
        const oFoto = fotoValida(o.imagem ?? o.foto);
        if (oFoto === null) { erro('opcoes', `Grupo "${gNome}", opção "${oNome}": foto inválida.`, nome); return; }
        opcoes.push({ id: oId, nome: oNome, descricao: texto(o.descricao, 200),
          ...(oFoto ? { imagem: oFoto } : {}), precoCentavos: preco,
          ...(precosPorTamanho ? { precosPorTamanho } : {}),
          disponivel: o.disponivel !== false, destaque: o.destaque === true,
          ordem: inteiro(o.ordem, 0, 9999) ?? opcoes.length });
      }
      if (!opcoes.length) { erro('gruposOpcoes', `Grupo "${gNome}" sem nenhuma opção.`, nome); return; }
      const disponiveis = opcoes.filter((o) => o.disponivel).length;
      let min = inteiro(g.min, 0, 99); let max = inteiro(g.max, 0, 99);
      if (g.obrigatorio === true && (min === null || min < 1)) min = 1;
      if (min === null) min = 0;
      if (max === null) max = Math.max(min, disponiveis);
      if (max < 1 || min > max) { erro('gruposOpcoes', `Grupo "${gNome}": mínimo (${min}) não pode ser maior que o máximo (${max}).`, nome); return; }
      if (min > disponiveis) { erro('gruposOpcoes', `Grupo "${gNome}": exige ${min} escolha(s), mas só há ${disponiveis} opção(ões) disponível(is).`, nome); return; }
      let maxPorTamanho;
      if (g.maxPorTamanho && typeof g.maxPorTamanho === 'object') {
        maxPorTamanho = {};
        for (const [k, v] of Object.entries(g.maxPorTamanho)) {
          const m = inteiro(v, 1, 99);
          if (m === null || m < min) { erro('gruposOpcoes', `Grupo "${gNome}": limite inválido para o tamanho "${k}".`, nome); return; }
          maxPorTamanho[slug(k)] = m;
        }
      }
      if (g.regra && g.regra !== 'fracionado') { erro('gruposOpcoes', `Grupo "${gNome}": regra desconhecida "${g.regra}".`, nome); return; }
      gruposOpcoes.push({ id: gId, nome: gNome, descricao: texto(g.descricao, 200),
        min, max, obrigatorio: min > 0, ...(maxPorTamanho ? { maxPorTamanho } : {}),
        ...(g.regra ? { regra: g.regra } : {}), ordem: inteiro(g.ordem, 0, 9999) ?? gruposOpcoes.length,
        opcoes: opcoes.sort((a, b) => a.ordem - b.ordem) });
    }

    const categoriaNome = texto(bruto.categoria, 60);
    const categoriaId = slug(bruto.categoriaId || categoriaNome || 'geral') || 'geral';
    if (!categoriasMap.has(categoriaId)) {
      categoriasMap.set(categoriaId, { id: categoriaId, nome: categoriaNome || categoriaId,
        descricao: '', ordem: categoriasMap.size, ativa: true });
    }
    itens.push({ id, ...(sku ? { sku } : {}), categoriaId, nome,
      descricao: texto(bruto.descricao, 500), ...(foto ? { imagem: foto } : {}),
      disponivel: bruto.disponivel !== false, destaque: bruto.destaque === true,
      ordem: inteiro(bruto.ordem, 0, 9999) ?? idx,
      ...(texto(bruto.serve, 60) ? { serve: texto(bruto.serve, 60) } : {}),
      ...(inteiro(bruto.tempoPreparoMin, 1, 600) ? { tempoPreparoMin: inteiro(bruto.tempoPreparoMin, 1, 600) } : {}),
      tags: Array.isArray(bruto.tags) ? [...new Set(bruto.tags.map((t) => texto(t, 30)).filter(Boolean))].slice(0, 10) : [],
      tamanhos: tamanhos.sort((a, b) => a.ordem - b.ordem), adicionais,
      ...(gruposOpcoes.length ? { gruposOpcoes: gruposOpcoes.sort((a, b) => a.ordem - b.ordem) } : {}) });
  });
  if (erros.length) return { ok: false, erro: 'catalogo_invalido', erros,
    aviso: erros.map((e) => `${e.item ? e.item + ': ' : ''}${e.mensagem}`).join(' ') };

  const anterior = perfil?.catalogo || {};
  const taxasEntrega = {};
  for (const [bairro, taxa] of Object.entries(dados.taxasEntrega ?? anterior.taxasEntrega ?? {})) {
    const v = Number(taxa);
    if (!Number.isInteger(v) || v < 0 || v > 1_000_000) {
      return { ok: false, erro: 'taxa_entrega_invalida', bairro,
        erros: [{ campo: 'taxasEntrega', mensagem: `Taxa inválida para o bairro "${bairro}" (use centavos, ex.: 500 = R$ 5,00).` }] };
    }
    taxasEntrega[slug(bairro).replace(/-/g, ' ')] = v;
  }
  let horario = dados.horario ?? anterior.horario ?? perfil?.horario;
  if (horario) {
    const abre = Number(horario.abre); const fecha = Number(horario.fecha);
    if (![abre, fecha].every((h) => Number.isInteger(h) && h >= 0 && h <= 23)) {
      return { ok: false, erro: 'horario_invalido',
        erros: [{ campo: 'horario', mensagem: 'Horário deve ser hora cheia entre 0 e 23.' }] };
    }
    horario = { abre, fecha };
  }
  const pedidoMinimo = dados.pedidoMinimoCentavos ?? anterior.pedidoMinimoCentavos;
  if (pedidoMinimo !== undefined && pedidoMinimo !== null
    && (!Number.isInteger(pedidoMinimo) || pedidoMinimo < 0 || pedidoMinimo > 10_000_000)) {
    return { ok: false, erro: 'pedido_minimo_invalido',
      erros: [{ campo: 'pedidoMinimoCentavos', mensagem: 'Pedido mínimo inválido (use centavos).' }] };
  }
  const meta = (campo, max) => texto(dados[campo] ?? anterior[campo], max);
  return { ok: true, catalogo: {
    tenantId: perfil.tenantId, nome: texto(dados.nome, 80) || perfil.nome, horario,
    ...(meta('cidade', 80) ? { cidade: meta('cidade', 80) } : {}),
    ...(Number.isFinite(Number(dados.avaliacao ?? anterior.avaliacao)) && (dados.avaliacao ?? anterior.avaliacao) != null
      ? { avaliacao: Number(dados.avaliacao ?? anterior.avaliacao) } : {}),
    ...(meta('abreTexto', 60) ? { abreTexto: meta('abreTexto', 60) } : {}),
    ...(meta('fusoHorario', 60) ? { fusoHorario: meta('fusoHorario', 60) } : {}),
    ...(pedidoMinimo ? { pedidoMinimoCentavos: pedidoMinimo } : {}),
    categorias: [...categoriasMap.values()].sort((a, b) => a.ordem - b.ordem),
    itens: itens.sort((a, b) => a.ordem - b.ordem), taxasEntrega,
  } };
}

// Importação em lote: JSON (lista ou {itens}) ou CSV com cabeçalho
// nome;categoria;descricao;preco;imagem;disponivel;destaque ( ; ou , )
function importarLote({ formato, conteudo } = {}) {
  const bruto = String(conteudo ?? '').trim();
  if (!bruto) return { ok: false, erro: 'conteudo_vazio', aviso: 'Cole os produtos ou escolha um arquivo.' };
  if (bruto.length > 900_000) return { ok: false, erro: 'conteudo_muito_grande' };
  const ehJson = formato === 'json' || (!formato && /^[[{]/.test(bruto));
  if (ehJson) {
    try {
      const dados = JSON.parse(bruto);
      const itens = Array.isArray(dados) ? dados : dados.itens;
      if (!Array.isArray(itens) || !itens.length) return { ok: false, erro: 'json_sem_itens',
        aviso: 'O JSON deve ser uma lista de produtos ou um objeto com "itens".' };
      return { ok: true, itens, categorias: Array.isArray(dados.categorias) ? dados.categorias : undefined };
    } catch { return { ok: false, erro: 'json_invalido', aviso: 'JSON inválido: confira vírgulas e aspas.' }; }
  }
  const linhas = bruto.split(/\r?\n/).filter((l) => l.trim());
  if (linhas.length < 2) return { ok: false, erro: 'csv_sem_linhas',
    aviso: 'CSV precisa do cabeçalho e de pelo menos um produto.' };
  const sep = linhas[0].includes(';') ? ';' : ',';
  const cab = linhas[0].split(sep).map((c) => slug(c));
  const col = (...nomes) => cab.findIndex((c) => nomes.includes(c));
  const iNome = col('nome', 'produto', 'item'); const iPreco = col('preco', 'valor', 'preco-centavos');
  if (iNome < 0 || iPreco < 0) return { ok: false, erro: 'csv_cabecalho_invalido',
    aviso: 'Cabeçalho do CSV precisa ter pelo menos: nome;preco (ex.: Pizza Mussarela;49,90).' };
  const idx = { categoria: col('categoria'), descricao: col('descricao'), imagem: col('imagem', 'foto'),
    disponivel: col('disponivel'), destaque: col('destaque'), ordem: col('ordem'), sku: col('sku', 'codigo') };
  const sim = (v) => /^(sim|s|true|1|x)$/i.test(String(v || '').trim());
  const itens = linhas.slice(1).map((linha) => {
    const c = linha.split(sep).map((v) => v.trim().replace(/^"|"$/g, ''));
    return { nome: c[iNome], preco: c[iPreco],
      ...(idx.categoria >= 0 && c[idx.categoria] ? { categoria: c[idx.categoria] } : {}),
      ...(idx.descricao >= 0 && c[idx.descricao] ? { descricao: c[idx.descricao] } : {}),
      ...(idx.imagem >= 0 && c[idx.imagem] ? { imagem: c[idx.imagem] } : {}),
      ...(idx.sku >= 0 && c[idx.sku] ? { sku: c[idx.sku] } : {}),
      ...(idx.ordem >= 0 && c[idx.ordem] ? { ordem: Number(c[idx.ordem]) } : {}),
      disponivel: idx.disponivel >= 0 && c[idx.disponivel] ? sim(c[idx.disponivel]) : true,
      destaque: idx.destaque >= 0 ? sim(c[idx.destaque]) : false };
  });
  return { ok: true, itens };
}

module.exports = { normalizarCatalogo, importarLote, precoCentavosDe, slug, texto };
