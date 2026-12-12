'use strict';
// Autenticação FoodFlow: restaurante, entregador e consumidor (fluxos do
// FoodFlow antigo: /api/auth/login, /api/auth/register, register-driver,
// register-restaurant), com segurança atual: senha só como hash scrypt com
// salt, sessão opaca guardada como sha256, papéis separados.
const crypto = require('node:crypto');

const PAPEIS = ['restaurante', 'entregador', 'consumidor'];
// 'motoboy' é nome legado: aceito na entrada, nunca exibido nem gravado em conta nova.
const normalizarPapel = (p) => p === 'motoboy' || p === 'driver' ? 'entregador' : p;
const SESSAO_MS = 7 * 24 * 60 * 60 * 1000;
const texto = (v, max) => String(v ?? '').trim().slice(0, max);
const emailNorm = (v) => texto(v, 160).toLowerCase();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const hashSessao = (t) => crypto.createHash('sha256').update(String(t)).digest('hex');

function hashSenha(senha) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(String(senha), salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$16384$8$1$${salt.toString('base64')}$${hash.toString('base64')}`;
}
function verificarSenha(senha, registro) {
  try {
    const [, n, r, p, saltB64, hashB64] = String(registro || '').split('$');
    const esperado = Buffer.from(hashB64, 'base64');
    const calculado = crypto.scryptSync(String(senha), Buffer.from(saltB64, 'base64'),
      esperado.length, { N: Number(n), r: Number(r), p: Number(p) });
    return calculado.length === esperado.length && crypto.timingSafeEqual(calculado, esperado);
  } catch { return false; }
}
// Hash descartável: login de e-mail inexistente custa o mesmo (sem enumeração por tempo).
const HASH_DUMMY = hashSenha(crypto.randomBytes(24).toString('base64'));

function visaoUsuario(u) {
  if (!u) return null;
  const { senhaHash, ...resto } = u;
  return { ...resto, papel: normalizarPapel(resto.papel) };
}

function criarAuth({ persistencia = null, tenants = null, agora = () => new Date() } = {}) {
  // Fallback em memória quando a persistência injetada não conhece usuários.
  const memUsuarios = new Map(); const memSessoes = new Map();
  const usaPers = Boolean(persistencia?.salvarUsuario);
  const store = {
    async salvarUsuario(u) { if (usaPers) return persistencia.salvarUsuario(structuredClone(u)); memUsuarios.set(u.id, structuredClone(u)); },
    async usuarioPorEmail(email) {
      if (usaPers) return persistencia.carregarUsuarioPorEmail(email);
      return [...memUsuarios.values()].find((u) => u.email === email) || null;
    },
    async usuarioPorId(id) {
      if (usaPers) return persistencia.carregarUsuario(id);
      return memUsuarios.get(id) || null;
    },
    async listarUsuarios() {
      if (usaPers) return persistencia.listarUsuarios();
      return [...memUsuarios.values()];
    },
    async salvarSessao(s) { if (usaPers) return persistencia.salvarSessao(s); memSessoes.set(s.tokenHash, s); },
    async sessao(tokenHash) {
      if (usaPers) return persistencia.carregarSessao(tokenHash);
      return memSessoes.get(tokenHash) || null;
    },
    async apagarSessao(tokenHash) { if (usaPers) return persistencia.apagarSessao(tokenHash); memSessoes.delete(tokenHash); },
  };
  // init da persistência é do servidor (preparar): chamar aqui em paralelo
  // disputava o DDL e derrubava a carga inicial.

  const tentativas = new Map(); // chave -> [timestamps] anti força-bruta
  function limitado(chave) {
    const agoraMs = agora().getTime();
    const janela = (tentativas.get(chave) || []).filter((t) => agoraMs - t < 15 * 60_000);
    tentativas.set(chave, janela);
    return janela.length >= 10;
  }
  function registrarFalha(chave) {
    const janela = tentativas.get(chave) || []; janela.push(agora().getTime());
    tentativas.set(chave, janela);
  }

  async function criarSessao(usuario) {
    const token = `ffs_${crypto.randomBytes(32).toString('base64url')}`;
    const expiraEm = new Date(agora().getTime() + SESSAO_MS).toISOString();
    await store.salvarSessao({ tokenHash: hashSessao(token), usuarioId: usuario.id,
      papel: usuario.papel, criadoEm: agora().toISOString(), expiraEm });
    return { token, expiraEm };
  }

  async function cadastrar(papelBruto, dados = {}) {
    const papel = normalizarPapel(papelBruto);
    if (!PAPEIS.includes(papel)) return { ok: false, erro: 'papel_invalido' };
    const nome = texto(dados.nome, 100);
    const email = emailNorm(dados.email);
    const senha = String(dados.senha ?? dados.password ?? '');
    const telefone = texto(dados.telefone ?? dados.phone, 20).replace(/\D/g, '');
    if (nome.length < 2) return { ok: false, erro: 'nome_invalido' };
    if (!EMAIL_RE.test(email)) return { ok: false, erro: 'email_invalido' };
    if (senha.length < 8 || senha.length > 200) return { ok: false, erro: 'senha_fraca', aviso: 'A senha precisa ter pelo menos 8 caracteres.' };
    if (telefone && (telefone.length < 10 || telefone.length > 13)) return { ok: false, erro: 'telefone_invalido' };
    if (await store.usuarioPorEmail(email)) return { ok: false, erro: 'email_ja_cadastrado' };

    const usuario = { id: crypto.randomUUID(), papel, nome, email, telefone: telefone || null,
      senhaHash: hashSenha(senha), tenantId: null, criadoEm: agora().toISOString() };

    if (papel === 'restaurante') {
      if (!tenants) return { ok: false, erro: 'cadastro_indisponivel' };
      const nomeRestaurante = texto(dados.nomeRestaurante || dados.restaurante, 80);
      const tenantPedido = texto(dados.tenantId, 64).toLowerCase();
      if (tenantPedido) {
        const existente = await tenants.obterExistente(tenantPedido);
        if (existente) {
          // Vincular-se a restaurante JÁ cadastrado (ex.: Wilson) exige o
          // token do próprio restaurante: ninguém assume a loja alheia.
          const tokenOk = dados.tokenRestaurante
            && await tenants.verificarToken(tenantPedido, dados.tokenRestaurante);
          if (!tokenOk) return { ok: false, erro: 'vinculo_nao_autorizado',
            aviso: 'Este restaurante já está cadastrado. Para vincular sua conta, informe o token do restaurante (ou fale com a equipe FoodFlow).' };
          usuario.tenantId = tenantPedido;
          usuario.nomeRestaurante = existente.nome;
        } else {
          const r = await tenants.cadastrar({ nome: nomeRestaurante || nome, tenantId: tenantPedido });
          if (!r.ok) return r;
          usuario.tenantId = r.tenantId; usuario.nomeRestaurante = nomeRestaurante || nome;
        }
      } else {
        if (nomeRestaurante.length < 2) return { ok: false, erro: 'nome_restaurante_invalido' };
        const r = await tenants.cadastrar({ nome: nomeRestaurante });
        if (!r.ok) return r;
        usuario.tenantId = r.tenantId; usuario.nomeRestaurante = nomeRestaurante;
      }
    }
    if (papel === 'entregador') {
      usuario.veiculo = texto(dados.veiculo || dados.vehicleType, 40) || null;
      usuario.placa = texto(dados.placa || dados.plateNumber, 10).toUpperCase() || null;
      const tenantPedido = texto(dados.tenantId, 64).toLowerCase();
      if (tenantPedido) {
        const existente = tenants && await tenants.obterExistente(tenantPedido);
        if (!existente) return { ok: false, erro: 'restaurante_nao_encontrado' };
        usuario.tenantId = tenantPedido; // restaurante para o qual entrega (opcional)
        usuario.nomeRestaurante = existente.nome;
      }
    }
    if (papel === 'consumidor') {
      usuario.endereco = texto(dados.endereco, 300) || null;
      usuario.bairro = texto(dados.bairro, 80) || null;
    }
    await store.salvarUsuario(usuario);
    const sessao = await criarSessao(usuario);
    return { ok: true, usuario: visaoUsuario(usuario), ...sessao };
  }

  async function login({ email, senha, papel } = {}, chaveLimite = '') {
    const chave = `${chaveLimite}:${emailNorm(email)}`;
    if (limitado(chave)) return { ok: false, erro: 'muitas_tentativas', aviso: 'Muitas tentativas. Aguarde alguns minutos e tente de novo.' };
    const usuario = await store.usuarioPorEmail(emailNorm(email));
    const senhaOk = verificarSenha(String(senha ?? ''), usuario?.senhaHash || HASH_DUMMY);
    if (!usuario || !senhaOk || (papel && normalizarPapel(usuario.papel) !== normalizarPapel(papel))) {
      registrarFalha(chave);
      return { ok: false, erro: 'credenciais_invalidas', aviso: 'E-mail ou senha não conferem para este acesso.' };
    }
    tentativas.delete(chave);
    const sessao = await criarSessao(usuario);
    return { ok: true, usuario: visaoUsuario(usuario), ...sessao };
  }

  async function usuarioDaSessao(token) {
    if (!token) return null;
    const sessao = await store.sessao(hashSessao(token));
    if (!sessao) return null;
    if (new Date(sessao.expiraEm).getTime() < agora().getTime()) {
      await store.apagarSessao(sessao.tokenHash).catch(() => {});
      return null;
    }
    const usuario = await store.usuarioPorId(sessao.usuarioId);
    return usuario ? visaoUsuario(usuario) : null;
  }
  async function logout(token) {
    if (token) await store.apagarSessao(hashSessao(token)).catch(() => {});
    return { ok: true };
  }
  async function entregadoresDoTenant(tenantId) {
    const todos = await store.listarUsuarios();
    return todos.filter((u) => normalizarPapel(u.papel) === 'entregador' && (!u.tenantId || u.tenantId === tenantId))
      .map((u) => ({ id: u.id, nome: u.nome, telefone: u.telefone, veiculo: u.veiculo, placa: u.placa, tenantId: u.tenantId }));
  }
  async function entregadorPorId(id) {
    const u = await store.usuarioPorId(id);
    return u && normalizarPapel(u.papel) === 'entregador' ? visaoUsuario(u) : null;
  }
  return { cadastrar, login, logout, usuarioDaSessao, entregadoresDoTenant, entregadorPorId,
    motoboysDoTenant: entregadoresDoTenant, motoboyPorId: entregadorPorId, PAPEIS, normalizarPapel };
}

module.exports = { criarAuth, hashSenha, verificarSenha, PAPEIS, normalizarPapel };
