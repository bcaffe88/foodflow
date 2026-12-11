'use strict';
// Persistência multi-tenant do FoodFlow agente.
// - Com DATABASE_URL: Postgres (tabelas foodflow_*), tudo chaveado por tenant_id.
// - Sem DATABASE_URL: memória (fallback, mesmo comportamento de antes).
// Nenhum segredo no código: a URL vem só do ambiente.

const clone = (v) => (v === undefined ? undefined : structuredClone(v));

function criarPersistenciaMemoria() {
  const carrinhos = new Map(); // `${tenant}:${telefone}` -> carrinho
  const pedidos = new Map();   // `${tenant}:${id}` -> pedido
  const mensagens = new Set(); // `${tenant}:${mensagemId}`
  const handoffs = [];
  const contadores = new Map();
  const tenants = new Map();
  const usuarios = new Map(); const sessoes = new Map();
  return {
    modo: 'memoria',
    async init() {},
    async salvarCarrinho(tenantId, telefone, carrinho) {
      carrinhos.set(`${tenantId}:${telefone}`, clone(carrinho));
    },
    async carregarCarrinhos(tenantId) {
      const out = [];
      for (const [chave, carrinho] of carrinhos) {
        if (chave.startsWith(`${tenantId}:`)) out.push({ telefone: chave.slice(tenantId.length + 1), carrinho: clone(carrinho) });
      }
      return out;
    },
    async apagarCarrinho(tenantId, telefone) { carrinhos.delete(`${tenantId}:${telefone}`); },
    async salvarPedido(pedido) { pedidos.set(`${pedido.tenantId}:${pedido.id}`, clone(pedido)); },
    async carregarPedidos(tenantId) {
      return [...pedidos.values()].filter((p) => p.tenantId === tenantId).map(clone);
    },
    async carregarPedido(tenantId, pedidoId) {
      const p = pedidos.get(`${tenantId}:${pedidoId}`);
      return p ? clone(p) : null;
    },
    async registrarMensagemVista(tenantId, mensagemId) {
      const chave = `${tenantId}:${mensagemId}`;
      if (mensagens.has(chave)) return false;
      mensagens.add(chave);
      return true;
    },
    async carregarMensagensVistas(tenantId) {
      return [...mensagens].filter((c) => c.startsWith(`${tenantId}:`)).map((c) => c.slice(tenantId.length + 1));
    },
    async registrarHandoff(handoff) { handoffs.push(clone(handoff)); },
    async carregarHandoffs(tenantId) { return handoffs.filter((h) => h.tenantId === tenantId).map(clone); },
    async salvarContador(tenantId, ultimo) { contadores.set(tenantId, ultimo); },
    async carregarContador(tenantId) { return contadores.get(tenantId) || 0; },
    async salvarTenant(perfil) { tenants.set(perfil.tenantId, clone(perfil)); },
    async carregarTenant(tenantId) { const t = tenants.get(tenantId); return t ? clone(t) : null; },
    async listarTenants() { return [...tenants.values()].map(clone); },
    async carregarPedidoPorId(pedidoId) {
      const p = [...pedidos.values()].find((x) => x.id === pedidoId);
      return p ? clone(p) : null;
    },
    async listarPedidos() { return [...pedidos.values()].map(clone); },
    async salvarUsuario(u) { usuarios.set(u.id, clone(u)); },
    async carregarUsuario(id) { const u = usuarios.get(id); return u ? clone(u) : null; },
    async carregarUsuarioPorEmail(email) {
      const u = [...usuarios.values()].find((x) => x.email === email); return u ? clone(u) : null;
    },
    async listarUsuarios() { return [...usuarios.values()].map(clone); },
    async salvarSessao(sessao) { sessoes.set(sessao.tokenHash, clone(sessao)); },
    async carregarSessao(tokenHash) { const x = sessoes.get(tokenHash); return x ? clone(x) : null; },
    async apagarSessao(tokenHash) { sessoes.delete(tokenHash); },
    async fechar() {},
    _dados: { carrinhos, pedidos, mensagens, handoffs, contadores, tenants, usuarios, sessoes },
  };
}

const DDL = [
  `CREATE TABLE IF NOT EXISTS foodflow_carrinhos (
     tenant_id TEXT NOT NULL, telefone TEXT NOT NULL, dados JSONB NOT NULL,
     atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
     PRIMARY KEY (tenant_id, telefone))`,
  `CREATE TABLE IF NOT EXISTS foodflow_pedidos (
     tenant_id TEXT NOT NULL, id TEXT NOT NULL, telefone TEXT NOT NULL,
     status TEXT NOT NULL, dados JSONB NOT NULL,
     criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
     atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
     PRIMARY KEY (tenant_id, id))`,
  `CREATE INDEX IF NOT EXISTS foodflow_pedidos_tenant_status
     ON foodflow_pedidos (tenant_id, status)`,
  `CREATE TABLE IF NOT EXISTS foodflow_mensagens_vistas (
     tenant_id TEXT NOT NULL, mensagem_id TEXT NOT NULL,
     visto_em TIMESTAMPTZ NOT NULL DEFAULT now(),
     PRIMARY KEY (tenant_id, mensagem_id))`,
  `CREATE TABLE IF NOT EXISTS foodflow_handoffs (
     id BIGSERIAL PRIMARY KEY, tenant_id TEXT NOT NULL, telefone TEXT NOT NULL,
     motivo TEXT NOT NULL, dados JSONB NOT NULL,
     criado_em TIMESTAMPTZ NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS foodflow_contadores (
     tenant_id TEXT PRIMARY KEY, ultimo_pedido INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS foodflow_tenants (
     tenant_id TEXT PRIMARY KEY, dados JSONB NOT NULL,
     atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS foodflow_usuarios (
     id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, papel TEXT NOT NULL,
     tenant_id TEXT, dados JSONB NOT NULL,
     criado_em TIMESTAMPTZ NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS foodflow_sessoes (
     token_hash TEXT PRIMARY KEY, usuario_id TEXT NOT NULL,
     expira_em TIMESTAMPTZ NOT NULL, dados JSONB NOT NULL)`,
];

function sslPara(connectionString) {
  try {
    const u = new URL(connectionString);
    if (u.searchParams.get('sslmode') === 'require') return { rejectUnauthorized: false };
    // Proxy público da Railway exige SSL; rede interna (*.railway.internal) não.
    if (/\.proxy\.rlwy\.net$/.test(u.hostname)) return { rejectUnauthorized: false };
  } catch { /* URL inválida: deixa o pg reportar */ }
  return undefined;
}

// poolImpl injetável para testes (mock); em produção usa o pacote `pg`.
function criarPersistenciaPostgres({ connectionString, poolImpl } = {}) {
  if (!connectionString && !poolImpl) throw new Error('DATABASE_URL é obrigatória para Postgres');
  let pool = poolImpl || null;
  const obterPool = () => {
    if (!pool) {
      const { Pool } = require('pg'); // lazy: fallback memória não precisa do driver
      pool = new Pool({ connectionString, ssl: sslPara(connectionString), max: 5 });
    }
    return pool;
  };
  const q = (sql, params) => obterPool().query(sql, params);
  let initPromise = null;
  return {
    modo: 'postgres',
    // Memoizado: chamadas simultâneas compartilham o mesmo DDL (sem corrida).
    init() {
      if (!initPromise) initPromise = (async () => { for (const sql of DDL) await q(sql); })()
        .catch((e) => { initPromise = null; throw e; });
      return initPromise;
    },
    async salvarCarrinho(tenantId, telefone, carrinho) {
      await q(`INSERT INTO foodflow_carrinhos (tenant_id, telefone, dados) VALUES ($1,$2,$3)
               ON CONFLICT (tenant_id, telefone) DO UPDATE SET dados = EXCLUDED.dados, atualizado_em = now()`,
        [tenantId, telefone, JSON.stringify(carrinho)]);
    },
    async carregarCarrinhos(tenantId) {
      const r = await q('SELECT telefone, dados FROM foodflow_carrinhos WHERE tenant_id = $1', [tenantId]);
      return r.rows.map((row) => ({ telefone: row.telefone, carrinho: row.dados }));
    },
    async apagarCarrinho(tenantId, telefone) {
      await q('DELETE FROM foodflow_carrinhos WHERE tenant_id = $1 AND telefone = $2', [tenantId, telefone]);
    },
    async salvarPedido(pedido) {
      await q(`INSERT INTO foodflow_pedidos (tenant_id, id, telefone, status, dados) VALUES ($1,$2,$3,$4,$5)
               ON CONFLICT (tenant_id, id) DO UPDATE SET status = EXCLUDED.status, dados = EXCLUDED.dados, atualizado_em = now()`,
        [pedido.tenantId, pedido.id, pedido.telefone, pedido.status, JSON.stringify(pedido)]);
    },
    async carregarPedidos(tenantId) {
      const r = await q('SELECT dados FROM foodflow_pedidos WHERE tenant_id = $1 ORDER BY criado_em', [tenantId]);
      return r.rows.map((row) => row.dados);
    },
    async carregarPedido(tenantId, pedidoId) {
      const r = await q('SELECT dados FROM foodflow_pedidos WHERE tenant_id = $1 AND id = $2', [tenantId, pedidoId]);
      return r.rows[0] ? r.rows[0].dados : null;
    },
    async registrarMensagemVista(tenantId, mensagemId) {
      const r = await q(`INSERT INTO foodflow_mensagens_vistas (tenant_id, mensagem_id) VALUES ($1,$2)
                         ON CONFLICT DO NOTHING`, [tenantId, mensagemId]);
      return r.rowCount > 0;
    },
    async carregarMensagensVistas(tenantId) {
      const r = await q('SELECT mensagem_id FROM foodflow_mensagens_vistas WHERE tenant_id = $1', [tenantId]);
      return r.rows.map((row) => row.mensagem_id);
    },
    async registrarHandoff(handoff) {
      await q('INSERT INTO foodflow_handoffs (tenant_id, telefone, motivo, dados) VALUES ($1,$2,$3,$4)',
        [handoff.tenantId, handoff.telefone, handoff.motivo, JSON.stringify(handoff)]);
    },
    async carregarHandoffs(tenantId) {
      const r = await q('SELECT dados FROM foodflow_handoffs WHERE tenant_id = $1 ORDER BY id', [tenantId]);
      return r.rows.map((row) => row.dados);
    },
    async salvarContador(tenantId, ultimo) {
      await q(`INSERT INTO foodflow_contadores (tenant_id, ultimo_pedido) VALUES ($1,$2)
               ON CONFLICT (tenant_id) DO UPDATE SET ultimo_pedido = GREATEST(foodflow_contadores.ultimo_pedido, EXCLUDED.ultimo_pedido)`,
        [tenantId, ultimo]);
    },
    async carregarContador(tenantId) {
      const r = await q('SELECT ultimo_pedido FROM foodflow_contadores WHERE tenant_id = $1', [tenantId]);
      return r.rows[0] ? Number(r.rows[0].ultimo_pedido) : 0;
    },
    async salvarTenant(perfil) {
      await q(`INSERT INTO foodflow_tenants (tenant_id, dados) VALUES ($1,$2)
               ON CONFLICT (tenant_id) DO UPDATE SET dados = EXCLUDED.dados, atualizado_em = now()`,
        [perfil.tenantId, JSON.stringify(perfil)]);
    },
    async carregarTenant(tenantId) {
      const r = await q('SELECT dados FROM foodflow_tenants WHERE tenant_id = $1', [tenantId]);
      return r.rows[0] ? r.rows[0].dados : null;
    },
    async listarTenants() {
      const r = await q('SELECT dados FROM foodflow_tenants');
      return r.rows.map((row) => row.dados);
    },
    async carregarPedidoPorId(pedidoId) {
      const r = await q('SELECT dados FROM foodflow_pedidos WHERE id = $1 LIMIT 1', [pedidoId]);
      return r.rows[0] ? r.rows[0].dados : null;
    },
    async listarPedidos() {
      const r = await q('SELECT dados FROM foodflow_pedidos ORDER BY criado_em DESC LIMIT 500');
      return r.rows.map((row) => row.dados);
    },
    async salvarUsuario(u) {
      await q(`INSERT INTO foodflow_usuarios (id, email, papel, tenant_id, dados) VALUES ($1,$2,$3,$4,$5)
               ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, papel = EXCLUDED.papel,
                 tenant_id = EXCLUDED.tenant_id, dados = EXCLUDED.dados`,
        [u.id, u.email, u.papel, u.tenantId || null, JSON.stringify(u)]);
    },
    async carregarUsuario(id) {
      const r = await q('SELECT dados FROM foodflow_usuarios WHERE id = $1', [id]);
      return r.rows[0] ? r.rows[0].dados : null;
    },
    async carregarUsuarioPorEmail(email) {
      const r = await q('SELECT dados FROM foodflow_usuarios WHERE email = $1', [email]);
      return r.rows[0] ? r.rows[0].dados : null;
    },
    async listarUsuarios() {
      const r = await q('SELECT dados FROM foodflow_usuarios ORDER BY criado_em');
      return r.rows.map((row) => row.dados);
    },
    async salvarSessao(sessao) {
      await q(`INSERT INTO foodflow_sessoes (token_hash, usuario_id, expira_em, dados) VALUES ($1,$2,$3,$4)
               ON CONFLICT (token_hash) DO UPDATE SET dados = EXCLUDED.dados, expira_em = EXCLUDED.expira_em`,
        [sessao.tokenHash, sessao.usuarioId, sessao.expiraEm, JSON.stringify(sessao)]);
    },
    async carregarSessao(tokenHash) {
      const r = await q('SELECT dados FROM foodflow_sessoes WHERE token_hash = $1', [tokenHash]);
      return r.rows[0] ? r.rows[0].dados : null;
    },
    async apagarSessao(tokenHash) {
      await q('DELETE FROM foodflow_sessoes WHERE token_hash = $1', [tokenHash]);
    },
    async fechar() { if (pool && pool.end) await pool.end(); },
  };
}

function criarPersistencia({ databaseUrl = process.env.DATABASE_URL, poolImpl } = {}) {
  if (databaseUrl || poolImpl) return criarPersistenciaPostgres({ connectionString: databaseUrl, poolImpl });
  return criarPersistenciaMemoria();
}

module.exports = { criarPersistencia, criarPersistenciaMemoria, criarPersistenciaPostgres, DDL };
