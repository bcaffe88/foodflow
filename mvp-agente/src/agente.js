'use strict';
const crypto = require('node:crypto');
const { criarPixMock } = require('./pix');

// Máquina de estados do pedido e transições permitidas.
const TRANSICOES = {
  aguardando_confirmacao: ['aguardando_pagamento', 'cancelado'],
  aguardando_pagamento: ['aceito', 'cancelado'],
  aceito: ['preparo', 'cancelado'],
  preparo: ['saiu_entrega', 'cancelado'],
  saiu_entrega: ['entregue'],
  entregue: [],
  cancelado: [],
};

const normalizar = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const brl = (centavos) => (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

function criarAgente({ catalogo: catalogoInicial, pixProvider = criarPixMock(), agora = () => new Date(), limiteMensagensPorMinuto = 5, persistencia = null } = {}) {
  if (!catalogoInicial) throw new Error('catalogo é obrigatório');
  let catalogo = catalogoInicial; // trocável via atualizarCatalogo (cardápio do tenant)
  const carrinhos = new Map(); // `${tenantId}:${telefone}` -> { itens: [...] }
  const pedidos = new Map();   // pedidoId -> pedido
  const mensagensVistas = new Set(); // idempotência de webhook
  const janelasFlood = new Map();    // conversa -> [timestamps ms]
  const handoffs = [];
  // Write-through: estado em memória é a leitura rápida; cada mutação entra
  // numa fila serializada para a persistência (Postgres ou memória).
  let filaPersistencia = Promise.resolve();
  const persistir = (fn) => {
    if (!persistencia) return;
    filaPersistencia = filaPersistencia.then(fn).catch((e) => console.error('persistencia:', e.message));
  };
  const tenantId = () => catalogo.tenantId;
  const persistirCarrinho = (telefone) => persistir(() => {
    const c = carrinhos.get(chave(telefone));
    return c ? persistencia.salvarCarrinho(tenantId(), telefone, structuredClone(c))
             : persistencia.apagarCarrinho(tenantId(), telefone);
  });
  const persistirPedido = (pedido) => persistir(() => persistencia.salvarPedido(structuredClone(pedido)));
  async function preparar() { // carrega estado do tenant (restart não apaga nada)
    if (!persistencia) return { modo: 'sem-persistencia' };
    await persistencia.init();
    for (const { telefone, carrinho } of await persistencia.carregarCarrinhos(tenantId())) {
      carrinhos.set(chave(telefone), carrinho);
    }
    for (const pedido of await persistencia.carregarPedidos(tenantId())) {
      pedidos.set(pedido.id, pedido);
    }
    for (const id of await persistencia.carregarMensagensVistas(tenantId())) mensagensVistas.add(id);
    for (const h of await persistencia.carregarHandoffs(tenantId())) handoffs.push(h);
    return { modo: persistencia.modo, pedidos: pedidos.size, carrinhos: carrinhos.size };
  }
  const flushPersistencia = () => filaPersistencia;
  let persistenciaIndisponivel = false;

  const chave = (telefone) => `${catalogo.tenantId}:${telefone}`;
  const itemPorId = (id) => catalogo.itens.find((i) => i.id === id);
  const carrinhoDe = (telefone) => {
    if (!carrinhos.has(chave(telefone))) carrinhos.set(chave(telefone), { itens: [] });
    return carrinhos.get(chave(telefone));
  };
  const dentroDoHorario = (data = agora()) => {
    // Horário do restaurante é local (America/Sao_Paulo), não o do servidor (UTC na Railway).
    const h = Number(new Intl.DateTimeFormat('pt-BR', { hour: 'numeric', hourCycle: 'h23', timeZone: catalogo.fusoHorario || 'America/Sao_Paulo' }).format(data)) % 24;
    if (!catalogo.horario) return true;
    const { abre, fecha } = catalogo.horario;
    if (abre === fecha) return true; // abre == fecha = aberto 24h
    return abre < fecha ? (h >= abre && h < fecha) : (h >= abre || h < fecha);
  };

  // Preço de uma linha SEMPRE recalculado do catálogo (nunca de texto livre).
  function precoLinha(linha) {
    const item = itemPorId(linha.itemId);
    const tamanho = item.tamanhos.find((t) => t.id === linha.tamanhoId);
    let unitario = tamanho.precoCentavos;
    for (const adId of linha.adicionais) {
      unitario += item.adicionais.find((a) => a.id === adId)?.precoCentavos || 0;
    }
    for (const grupo of item.gruposOpcoes || []) {
      const escolhidas = (linha.opcoes?.[grupo.id] || [])
        .map((id) => grupo.opcoes.find((o) => o.id === id)).filter(Boolean);
      const precoOp = (o) => o.precosPorTamanho?.[linha.tamanhoId] ?? o.precoCentavos ?? 0;
      if (grupo.regra === 'fracionado' && escolhidas.length) {
        unitario += Math.round(escolhidas.reduce((t, o) => t + precoOp(o), 0) / escolhidas.length);
      } else for (const o of escolhidas) unitario += precoOp(o);
    }
    return { unitarioCentavos: unitario, totalCentavos: unitario * linha.quantidade };
  }
  function linhasDetalhadas(telefone) {
    return carrinhoDe(telefone).itens.map((linha, indice) => {
      const item = itemPorId(linha.itemId);
      const tamanho = item?.tamanhos.find((t) => t.id === linha.tamanhoId);
      if (!item || !tamanho) return { indice, itemId: linha.itemId, nome: item?.nome || linha.itemId, tamanho: '',
        adicionais: [], quantidade: linha.quantidade, unitarioCentavos: 0, totalCentavos: 0,
        indisponivel: true }; // item/tamanho saiu do cardápio depois de entrar no carrinho
      const { unitarioCentavos, totalCentavos } = precoLinha(linha);
      return {
        indice, itemId: linha.itemId, nome: item.nome, tamanho: tamanho.nome,
        adicionais: linha.adicionais.map((id) => item.adicionais.find((a) => a.id === id)?.nome).filter(Boolean),
        opcoes: Object.fromEntries((item.gruposOpcoes || []).map((g) => [g.nome,
          (linha.opcoes?.[g.id] || []).map((id) => g.opcoes.find((o) => o.id === id)?.nome).filter(Boolean)])),
        quantidade: linha.quantidade, unitarioCentavos, totalCentavos,
      };
    });
  }
  const subtotal = (telefone) => linhasDetalhadas(telefone).reduce((s, l) => s + l.totalCentavos, 0);

  // ---- Ferramentas do agente (funções puras sobre o estado local) ----
  function listar_categoria(categoriaId) {
    const categoria = catalogo.categorias.find((c) => c.id === categoriaId);
    if (!categoria) return { ok: false, erro: 'categoria_nao_encontrada' };
    return {
      ok: true, categoria: categoria.nome,
      itens: catalogo.itens.filter((i) => i.categoriaId === categoriaId)
        .sort((a, b) => ((b.destaque ? 1 : 0) - (a.destaque ? 1 : 0)) || ((a.ordem || 0) - (b.ordem || 0)))
        .map((i) => ({
        id: i.id, nome: i.nome, descricao: i.descricao, disponivel: i.disponivel, destaque: !!i.destaque,
        ...(i.serve ? { serve: i.serve } : {}),
        tamanhos: i.tamanhos.map((t) => ({ id: t.id, nome: t.nome, preco: brl(t.precoCentavos) })),
        adicionais: (i.adicionais || []).filter((a) => a.disponivel !== false)
          .map((a) => ({ id: a.id, nome: a.nome, preco: brl(a.precoCentavos) })),
        gruposOpcoes: (i.gruposOpcoes || []).map((g) => ({ id: g.id, nome: g.nome, min: g.min || 0,
          max: g.max ?? 99, ...(g.maxPorTamanho ? { maxPorTamanho: g.maxPorTamanho } : {}),
          opcoes: g.opcoes.filter((o) => o.disponivel !== false).map((o) => ({ id: o.id, nome: o.nome,
            ...(o.precosPorTamanho ? { precosPorTamanho: Object.fromEntries(Object.entries(o.precosPorTamanho).map(([k, v]) => [k, brl(v)])) }
              : { preco: brl(o.precoCentavos || 0) }) })) })),
      })),
    };
  }
  function buscar_item(termo) {
    const t = normalizar(termo);
    const achados = catalogo.itens.filter((i) => normalizar(i.nome).includes(t) || normalizar(i.descricao).includes(t) || (i.tags || []).some((tag) => normalizar(tag).includes(t)) || normalizar(catalogo.categorias.find((c) => c.id === i.categoriaId)?.nome).includes(t));
    return { ok: true, itens: achados.slice(0, 20).map((i) => ({ id: i.id, nome: i.nome, categoriaId: i.categoriaId, disponivel: i.disponivel, destaque: !!i.destaque })) };
  }
  function adicionar_ao_carrinho(telefone, { itemId, tamanhoId, adicionais = [], quantidade = 1, opcoes = {} } = {}) {
    const item = itemPorId(itemId);
    if (!item) return { ok: false, erro: 'item_nao_encontrado' };
    if (!item.disponivel) return { ok: false, erro: 'item_indisponivel', nome: item.nome };
    const tamanho = item.tamanhos.find((t) => t.id === tamanhoId) || (item.tamanhos.length === 1 ? item.tamanhos[0] : null);
    if (!tamanho) return { ok: false, erro: 'tamanho_invalido', tamanhos: item.tamanhos.map((t) => t.id) };
    adicionais = [...new Set(adicionais)];
    for (const adId of adicionais) {
      if (!(item.adicionais || []).some((a) => a.id === adId && a.disponivel !== false)) return { ok: false, erro: 'adicional_invalido', adicional: adId };
    }
    for (const grupo of item.gruposOpcoes || []) {
      const sel = [...new Set(opcoes[grupo.id] || [])]; opcoes[grupo.id] = sel;
      const max = grupo.maxPorTamanho?.[tamanho.id] ?? grupo.max ?? 99;
      if (!Array.isArray(sel) || sel.length < (grupo.min || 0) || sel.length > max
        || sel.some((id) => !grupo.opcoes.some((o) => o.id === id && o.disponivel !== false
          && (o.precosPorTamanho ? o.precosPorTamanho[tamanho.id] !== undefined : true)))) {
        return { ok: false, erro: 'opcoes_invalidas', grupo: grupo.id, min: grupo.min || 0, max };
      }
    }
    if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > 50) return { ok: false, erro: 'quantidade_invalida' };
    const carrinho = carrinhoDe(telefone);
    const existente = carrinho.itens.find((l) => l.itemId === itemId && l.tamanhoId === tamanho.id
      && JSON.stringify([...l.adicionais].sort()) === JSON.stringify([...adicionais].sort())
      && JSON.stringify(l.opcoes || {}) === JSON.stringify(opcoes));
    if (existente) { if (existente.quantidade + quantidade > 50) return { ok: false, erro: 'quantidade_invalida' }; existente.quantidade += quantidade; }
    else carrinho.itens.push({ itemId, tamanhoId: tamanho.id, adicionais: [...adicionais], opcoes, quantidade });
    persistirCarrinho(telefone);
    return { ok: true, resumo: resumo_pedido(telefone) };
  }
  function limpar_carrinho(telefone) {
    carrinhos.delete(chave(telefone)); persistirCarrinho(telefone);
    return { ok: true };
  }
  function remover_item(telefone, indice) {
    const carrinho = carrinhoDe(telefone);
    if (!carrinho.itens[indice]) return { ok: false, erro: 'indice_invalido' };
    const [removido] = carrinho.itens.splice(indice, 1);
    persistirCarrinho(telefone);
    return { ok: true, removido: removido.itemId, resumo: resumo_pedido(telefone) };
  }
  function calcular_entrega(bairro) {
    const taxa = catalogo.taxasEntrega[normalizar(bairro)];
    if (taxa === undefined) return { ok: false, erro: 'bairro_nao_atendido', bairros: Object.keys(catalogo.taxasEntrega) };
    return { ok: true, bairro, taxaCentavos: taxa, taxa: brl(taxa) };
  }
  function resumo_pedido(telefone, bairro) {
    const linhas = linhasDetalhadas(telefone);
    const sub = subtotal(telefone);
    let entrega = null;
    if (bairro) {
      const calc = calcular_entrega(bairro);
      entrega = calc.ok ? calc.taxaCentavos : null;
    }
    return {
      ok: true, linhas, subtotalCentavos: sub, subtotal: brl(sub),
      taxaEntregaCentavos: entrega,
      totalCentavos: entrega === null ? null : sub + entrega,
      total: entrega === null ? null : brl(sub + entrega),
    };
  }
  function fechar_pedido(telefone, { bairro, endereco, confirmado = false, taxaAConfirmar = false, usuarioId = null, nomeCliente = null } = {}) {
    if (!dentroDoHorario()) return { ok: false, erro: 'fora_do_horario', horario: catalogo.horario };
    const linhas = linhasDetalhadas(telefone);
    if (linhas.length === 0) return { ok: false, erro: 'carrinho_vazio' };
    if (!endereco) return { ok: false, erro: 'endereco_obrigatorio' };
    if (linhas.some((l) => l.indisponivel)) return { ok: false, erro: 'item_indisponivel_no_carrinho' };
    if (catalogo.pedidoMinimoCentavos && subtotal(telefone) < catalogo.pedidoMinimoCentavos) {
      return { ok: false, erro: 'pedido_minimo_nao_atingido', pedidoMinimoCentavos: catalogo.pedidoMinimoCentavos };
    }
    let entrega = calcular_entrega(bairro);
    if (!entrega.ok && taxaAConfirmar) entrega = { ok: true, taxaCentavos: null };
    if (!entrega.ok) return entrega;
    const resumo = resumo_pedido(telefone, bairro);
    // Confirmação explícita é obrigatória: sem ela, devolve só o resumo.
    if (confirmado !== true) return { ok: false, erro: 'confirmacao_necessaria', resumo };
    const pedido = {
      // UUID: ID de status não enumerável (nada de PED-0001, PED-0002...).
      id: `PED-${crypto.randomUUID()}`,
      tenantId: catalogo.tenantId, telefone, linhas,
      subtotalCentavos: resumo.subtotalCentavos,
      taxaEntregaCentavos: entrega.taxaCentavos,
      totalCentavos: entrega.taxaCentavos === null ? resumo.subtotalCentavos : resumo.totalCentavos,
      taxaAConfirmar: entrega.taxaCentavos === null,
      bairro, endereco, usuarioId, nomeCliente, entregadorId: null, entregadorNome: null, motoboyId: null, motoboyNome: null, status: 'aguardando_confirmacao',
      historico: [{ status: 'aguardando_confirmacao', em: agora().toISOString() }],
      criadoEm: agora().toISOString(),
    };
    pedidos.set(pedido.id, pedido);
    transicionar(pedido, 'aguardando_pagamento'); // cliente já confirmou explicitamente
    carrinhos.delete(chave(telefone));
    persistirCarrinho(telefone);
    return { ok: true, pedido: structuredClone(pedido) };
  }
  function transicionar(pedido, novoStatus) {
    const permitidas = TRANSICOES[pedido.status] || [];
    if (!permitidas.includes(novoStatus)) {
      return { ok: false, erro: 'transicao_invalida', de: pedido.status, para: novoStatus, permitidas };
    }
    pedido.status = novoStatus;
    pedido.historico.push({ status: novoStatus, em: agora().toISOString() });
    persistirPedido(pedido);
    return { ok: true, pedido: structuredClone(pedido) };
  }
  function avancar_status(pedidoId, novoStatus) {
    const pedido = pedidos.get(pedidoId);
    if (!pedido) return { ok: false, erro: 'pedido_nao_encontrado' };
    return transicionar(pedido, novoStatus);
  }
  function atribuir_entregador(pedidoId, entregador) {
    const pedido = pedidos.get(pedidoId);
    if (!pedido) return { ok: false, erro: 'pedido_nao_encontrado' };
    if (['entregue', 'cancelado'].includes(pedido.status)) return { ok: false, erro: 'pedido_encerrado', status: pedido.status };
    pedido.entregadorId = entregador.id; pedido.entregadorNome = entregador.nome;
    // Espelho legado p/ pedidos/APIs antigos; a interface só mostra "entregador".
    pedido.motoboyId = entregador.id; pedido.motoboyNome = entregador.nome;
    pedido.historico.push({ status: pedido.status, em: agora().toISOString(), entregadorId: entregador.id });
    persistirPedido(pedido);
    return { ok: true, pedido: structuredClone(pedido) };
  }
  function gerar_pix(pedidoId) {
    const pedido = pedidos.get(pedidoId);
    if (!pedido) return { ok: false, erro: 'pedido_nao_encontrado' };
    if (pedido.status !== 'aguardando_pagamento') return { ok: false, erro: 'pedido_nao_aguarda_pagamento', status: pedido.status };
    const cobranca = pixProvider.criarCobranca({
      pedidoId, valorCentavos: pedido.totalCentavos,
      descricao: `Pedido ${pedidoId} - ${catalogo.nome}`,
    });
    pedido.pix = cobranca;
    persistirPedido(pedido);
    return { ok: true, pix: cobranca, total: brl(pedido.totalCentavos) };
  }
  // Chamado pelo webhook do provedor Pix (aqui, manualmente/mock nos testes).
  function confirmar_pagamento(pedidoId) {
    const pedido = pedidos.get(pedidoId);
    if (!pedido) return { ok: false, erro: 'pedido_nao_encontrado' };
    return transicionar(pedido, 'aceito');
  }
  function consultar_status(pedidoId) {
    const pedido = pedidos.get(pedidoId);
    if (!pedido) return { ok: false, erro: 'pedido_nao_encontrado' };
    return { ok: true, pedidoId, status: pedido.status, total: brl(pedido.totalCentavos), historico: structuredClone(pedido.historico) };
  }
  function chamar_humano(telefone, motivo = 'cliente_pediu') {
    const registro = { tenantId: catalogo.tenantId, telefone, motivo, em: agora().toISOString() };
    handoffs.push(registro);
    persistir(() => persistencia.registrarHandoff(structuredClone(registro)));
    return { ok: true, handoff: registro, mensagem: 'Um atendente humano vai continuar esta conversa.' };
  }

  // ---- Proteções herdadas da Sofia ----
  function registrar_mensagem(telefone) { // anti-flood simples: N mensagens/minuto por conversa
    const agoraMs = agora().getTime();
    const janela = (janelasFlood.get(chave(telefone)) || []).filter((t) => agoraMs - t < 60_000);
    janela.push(agoraMs);
    janelasFlood.set(chave(telefone), janela);
    return { ok: janela.length <= limiteMensagensPorMinuto, bloqueado: janela.length > limiteMensagensPorMinuto, mensagensNoMinuto: janela.length };
  }

  // ---- Webhook WhatsApp (formato Meta), sem chamar API externa ----
  // Retorna mensagens novas; duplicadas (mesmo message id) são ignoradas.
  function processar_webhook_meta(payload) {
    const novas = [];
    let duplicadas = 0;
    for (const entry of payload?.entry || []) {
      for (const change of entry.changes || []) {
        for (const msg of change.value?.messages || []) {
          if (mensagensVistas.has(msg.id)) { duplicadas += 1; continue; }
          mensagensVistas.add(msg.id);
          persistir(() => persistencia.registrarMensagemVista(tenantId(), msg.id));
          novas.push({
            id: msg.id, telefone: msg.from, tipo: msg.type,
            texto: msg.text?.body || null, timestamp: msg.timestamp || null,
          });
        }
      }
    }
    return { ok: true, novas, duplicadas };
  }

  // Mensagem vinda de outro canal (Evolution/QR): mesma idempotência do Meta.
  function processar_mensagem_externa({ id, telefone, texto, tipo = 'text', timestamp = null } = {}) {
    if (id && mensagensVistas.has(id)) return { ok: true, novas: [], duplicadas: 1 };
    if (id) { mensagensVistas.add(id);
      persistir(() => persistencia.registrarMensagemVista(tenantId(), id)); }
    return { ok: true, novas: [{ id, telefone, tipo, texto, timestamp }], duplicadas: 0 };
  }

  return {
    listar_categoria, buscar_item, adicionar_ao_carrinho, remover_item, limpar_carrinho,
    resumo_pedido, calcular_entrega, fechar_pedido, gerar_pix,
    confirmar_pagamento, avancar_status, consultar_status, chamar_humano, atribuir_entregador,
    atribuir_motoboy: atribuir_entregador,
    registrar_mensagem, dentroDoHorario, processar_webhook_meta, processar_mensagem_externa, preparar, flushPersistencia,
    atualizarCatalogo(novo) { if (novo) catalogo = novo; },
    get catalogoAtual() { return catalogo; },
    get persistenciaModo() { return persistenciaIndisponivel ? 'memoria-fallback' : (persistencia ? persistencia.modo : 'memoria'); },
    marcarPersistenciaIndisponivel() { persistenciaIndisponivel = true; },
    _estado: { carrinhos, pedidos, handoffs },
  };
}

module.exports = { criarAgente, TRANSICOES };
