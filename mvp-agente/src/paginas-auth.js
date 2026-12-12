'use strict';
// Páginas de acesso e painéis: restaurante, entregador e consumidor.
// Visual premium escuro/dourado, mesmo padrão da página inicial e do cardápio.
const PAPEIS_UI = {
  restaurante: { titulo: 'Restaurante', chamada: 'Gerencie pedidos, cardápio e entregas do seu restaurante.',
    painel: '/painel/restaurante' },
  entregador: { titulo: 'Entregador', chamada: 'Veja as entregas atribuídas a você e confirme cada entrega.',
    painel: '/painel/entregador' },
  consumidor: { titulo: 'Consumidor', chamada: 'Acompanhe seus pedidos e peça de novo com facilidade.',
    painel: '/painel/consumidor' },
};
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const CSS = `:root{color-scheme:dark;--bg:#0c0a09;--panel:#171310;--line:#3a2f24;--gold:#d4af37;--gold2:#f2d98c;--text:#f7f1e5;--muted:#c9bda9;--red:#e0655a;--green:#7fc98a}
*{box-sizing:border-box}body{margin:0;font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;background:radial-gradient(900px 500px at 80% -10%,#3a2a12 0,transparent 60%),var(--bg);color:var(--text);min-height:100vh}
main{max-width:640px;margin:0 auto;padding:28px 20px 64px}main.largo{max-width:980px}
nav{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.logo{font-size:26px;font-weight:800;color:var(--text);text-decoration:none}.logo span{color:var(--gold)}
nav .links{display:flex;gap:8px;flex-wrap:wrap}nav a.pill{color:var(--muted);text-decoration:none;border:1px solid var(--line);border-radius:999px;padding:8px 14px;font-size:14px}
nav a.pill.ativo{color:#201604;background:linear-gradient(135deg,var(--gold2),var(--gold));font-weight:750;border-color:transparent}
h1{font-size:clamp(30px,6vw,44px);margin:44px 0 10px;line-height:1.08}h1 em{color:var(--gold);font-style:normal}
.lead{color:var(--muted);line-height:1.65;margin:0 0 26px}
.card{background:linear-gradient(180deg,rgba(255,255,255,.045),rgba(255,255,255,.015));border:1px solid var(--line);border-radius:22px;padding:26px}
label{display:block;margin:16px 0 6px;font-weight:650;font-size:14px}
input,select{width:100%;padding:13px 14px;border:1px solid var(--line);border-radius:12px;background:#100d0a;color:var(--text);font:inherit}
input:focus,select:focus{outline:2px solid rgba(212,175,55,.5);border-color:transparent}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:0 14px}@media(max-width:560px){.grid2{grid-template-columns:1fr}}
button,.btn{display:inline-block;border:0;cursor:pointer;text-decoration:none;border-radius:14px;padding:14px 22px;font-weight:750;font:inherit}
.primary{background:linear-gradient(135deg,var(--gold2),var(--gold));color:#201604;width:100%;margin-top:24px}
.ghost{border:1px solid var(--line);color:var(--text);background:rgba(255,255,255,.03)}
#msg{min-height:1.4em;font-weight:650;margin:14px 0 0}#msg.erro{color:var(--red)}#msg.ok{color:var(--green)}
.troca{color:var(--muted);margin-top:20px;text-align:center}.troca a{color:var(--gold2)}
.tabs{display:flex;gap:8px;margin:0 0 22px;flex-wrap:wrap}.tabs a{flex:1;text-align:center;color:var(--muted);text-decoration:none;border:1px solid var(--line);border-radius:14px;padding:12px 8px;font-weight:700}
.tabs a.ativo{color:#201604;background:linear-gradient(135deg,var(--gold2),var(--gold));border-color:transparent}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:22px 0}
.stat{background:var(--panel);border:1px solid var(--line);border-radius:18px;padding:18px}.stat b{display:block;font-size:26px;color:var(--gold2)}.stat span{color:var(--muted);font-size:13px}
.pedido{background:var(--panel);border:1px solid var(--line);border-radius:18px;padding:18px;margin:12px 0}
.pedido .topo{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}
.status{border:1px solid var(--line);border-radius:999px;padding:4px 12px;font-size:12.5px;color:var(--gold2);font-weight:700}
.pedido p{color:var(--muted);line-height:1.6;margin:8px 0}.pedido ul{margin:8px 0;padding-left:18px;color:var(--muted);line-height:1.7}
.acoes{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.acoes button,.acoes .btn{padding:10px 16px;font-size:14px}
.acoes select{width:auto;flex:1;min-width:180px;padding:10px}
.vazio{color:var(--muted);text-align:center;padding:34px 10px;line-height:1.7}
footer{color:#968a78;font-size:13px;margin-top:34px;line-height:1.6;text-align:center}`;

function moldura({ titulo, corpo, largo = false }) {
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>${esc(titulo)} | FoodFlow</title><style>${CSS}</style></head><body>
<main class="${largo ? 'largo' : ''}">${corpo}
<footer>FoodFlow · Cardápio, atendimento e entregas para restaurantes.</footer></main></body></html>`;
}
const nav = (ativo) => `<nav><a class="logo" href="/">Food<span>Flow</span></a><div class="links">
${Object.entries(PAPEIS_UI).map(([p, ui]) => `<a class="pill ${p === ativo ? 'ativo' : ''}" href="/login/${p}">${ui.titulo}</a>`).join('')}
</div></nav>`;
const tabs = (ativo, base) => `<div class="tabs">${Object.entries(PAPEIS_UI)
  .map(([p, ui]) => `<a class="${p === ativo ? 'ativo' : ''}" href="${base}/${p}">${ui.titulo}</a>`).join('')}</div>`;

function paginaLogin(papel = 'consumidor') {
  const ui = PAPEIS_UI[papel] || PAPEIS_UI.consumidor;
  return moldura({ titulo: `Entrar — ${ui.titulo}`, corpo: `${nav(papel)}
<h1>Entrar como <em>${ui.titulo.toLowerCase()}</em></h1><p class="lead">${ui.chamada}</p>
<div class="card">${tabs(papel, '/login')}
<form id="f"><label for="email">E-mail</label><input id="email" type="email" required autocomplete="email" placeholder="seu@email.com">
<label for="senha">Senha</label><input id="senha" type="password" required autocomplete="current-password" placeholder="Sua senha">
<button class="primary" type="submit">Entrar</button><p id="msg" role="alert"></p></form></div>
<p class="troca">Ainda não tem conta? <a href="/cadastro/${papel}">Criar conta de ${ui.titulo.toLowerCase()}</a></p>
<script>
const papel=${JSON.stringify(papel)};
document.getElementById('f').addEventListener('submit',async(e)=>{e.preventDefault();
 const msg=document.getElementById('msg');msg.className='';msg.textContent='Entrando…';
 const r=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({papel,email:document.getElementById('email').value,senha:document.getElementById('senha').value})});
 const d=await r.json().catch(()=>({}));
 if(r.ok){msg.className='ok';msg.textContent='Bem-vindo! Abrindo seu painel…';location.href=${JSON.stringify(ui.painel)};}
 else{msg.className='erro';msg.textContent=d.aviso||'Não foi possível entrar. Confira e-mail e senha.';}});
</script>` });
}

function camposExtras(papel) {
  if (papel === 'restaurante') return `
<label for="nomeRestaurante">Nome do restaurante</label><input id="nomeRestaurante" placeholder="Nome da sua loja">
<div class="grid2"><div><label for="tenantId">Identificador do restaurante (opcional)</label><input id="tenantId" placeholder="ex.: minha-loja"></div>
<div><label for="tokenRestaurante">Token do restaurante (só p/ vincular loja já cadastrada)</label><input id="tokenRestaurante" type="password" autocomplete="off" placeholder="Token recebido no cadastro"></div></div>
<p class="lead" style="margin:12px 0 0;font-size:14px">Restaurante novo: informe só o nome e criamos sua loja com cardápio e configurações. Loja já cadastrada no FoodFlow: informe o identificador e o token dela para vincular sua conta.</p>`;
  if (papel === 'entregador') return `
<div class="grid2"><div><label for="veiculo">Veículo</label><input id="veiculo" placeholder="Ex.: Moto"></div>
<div><label for="placa">Placa</label><input id="placa" placeholder="ABC1D23"></div></div>
<label for="tenantId">Restaurante para o qual você entrega (opcional)</label><input id="tenantId" placeholder="ex.: minha-loja">`;
  return `<div class="grid2"><div><label for="endereco">Endereço de entrega</label><input id="endereco" placeholder="Rua, número"></div>
<div><label for="bairro">Bairro</label><input id="bairro" placeholder="Seu bairro"></div></div>`;
}

function paginaCadastro(papel = 'consumidor') {
  const ui = PAPEIS_UI[papel] || PAPEIS_UI.consumidor;
  return moldura({ titulo: `Criar conta — ${ui.titulo}`, corpo: `${nav(papel)}
<h1>Criar conta de <em>${ui.titulo.toLowerCase()}</em></h1><p class="lead">${ui.chamada}</p>
<div class="card">${tabs(papel, '/cadastro')}
<form id="f"><label for="nome">Seu nome</label><input id="nome" required autocomplete="name" placeholder="Nome completo">
<div class="grid2"><div><label for="email">E-mail</label><input id="email" type="email" required autocomplete="email" placeholder="seu@email.com"></div>
<div><label for="telefone">WhatsApp / telefone</label><input id="telefone" inputmode="tel" autocomplete="tel" placeholder="(87) 99999-0000"></div></div>
${camposExtras(papel)}
<label for="senha">Senha (mínimo 8 caracteres)</label><input id="senha" type="password" required minlength="8" autocomplete="new-password" placeholder="Crie uma senha">
<button class="primary" type="submit">Criar conta e entrar</button><p id="msg" role="alert"></p></form></div>
<p class="troca">Já tem conta? <a href="/login/${papel}">Entrar como ${ui.titulo.toLowerCase()}</a></p>
<script>
const papel=${JSON.stringify(papel)};const v=(id)=>document.getElementById(id)?.value||'';
document.getElementById('f').addEventListener('submit',async(e)=>{e.preventDefault();
 const msg=document.getElementById('msg');msg.className='';msg.textContent='Criando sua conta…';
 const corpo={nome:v('nome'),email:v('email'),telefone:v('telefone'),senha:v('senha'),
  nomeRestaurante:v('nomeRestaurante'),tenantId:v('tenantId'),tokenRestaurante:v('tokenRestaurante'),
  veiculo:v('veiculo'),placa:v('placa'),endereco:v('endereco'),bairro:v('bairro')};
 const r=await fetch('/api/auth/cadastro/'+papel,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(corpo)});
 const d=await r.json().catch(()=>({}));
 if(r.ok){msg.className='ok';msg.textContent='Conta criada! Abrindo seu painel…';location.href=${JSON.stringify(ui.painel)};}
 else{msg.className='erro';msg.textContent=d.aviso||'Não foi possível criar a conta. Confira os dados.';}});
</script>` });
}

function paginaPainel(papel) {
  const ui = PAPEIS_UI[papel];
  const extras = papel === 'restaurante'
    ? `<div class="acoes"><a class="btn ghost" id="link-cardapio" href="#">Ver cardápio público</a>
       <a class="btn ghost" id="link-config" href="#">Configurações, WhatsApp e catálogo</a></div>` : '';
  return moldura({ titulo: `Painel do ${ui.titulo}`, largo: true, corpo: `${nav(papel)}
<h1 id="saudacao">Painel do <em>${ui.titulo.toLowerCase()}</em></h1>
<p class="lead" id="sub">${ui.chamada}</p>
<div class="stats" id="stats"></div>${extras}
<h2 style="margin:30px 0 4px">${papel === 'entregador' ? 'Suas entregas' : papel === 'consumidor' ? 'Meus pedidos' : 'Fila de pedidos'}</h2>
<div id="lista"><p class="vazio">Carregando…</p></div>
<p class="troca"><button class="ghost" id="sair" type="button">Sair da conta</button></p>
<script>
const papel=${JSON.stringify(papel)};
const brl=(c)=>((c||0)/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const STATUS={aguardando_confirmacao:'Aguardando confirmação',aguardando_pagamento:'Aguardando pagamento',aceito:'Aceito',preparo:'Em preparo',saiu_entrega:'Saiu para entrega',entregue:'Entregue',cancelado:'Cancelado'};
const esc=(s)=>String(s??'').replace(/[&<>"]/g,(c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let entregadores=[];
async function carregar(){
 const r=await fetch('/api/painel/'+papel);
 if(r.status===401){location.href='/login/'+papel;return;}
 const d=await r.json();entregadores=d.entregadores||d.motoboys||[];
 document.getElementById('saudacao').innerHTML='Olá, <em>'+esc(d.usuario.nome.split(' ')[0])+'</em>';
 document.getElementById('sub').textContent=d.usuario.nomeRestaurante?d.usuario.nomeRestaurante+' · '+d.usuario.email:d.usuario.email;
 if(papel==='restaurante'&&d.usuario.tenantId){
   document.getElementById('link-cardapio').href='/cardapio/'+d.usuario.tenantId;
   document.getElementById('link-config').href='/configuracoes/'+d.usuario.tenantId;}
 document.getElementById('stats').innerHTML=(d.stats||[]).map(s=>'<div class="stat"><b>'+esc(s.valor)+'</b><span>'+esc(s.rotulo)+'</span></div>').join('');
 const lista=document.getElementById('lista');
 if(!d.pedidos.length){lista.innerHTML='<p class="vazio">'+(papel==='entregador'?'Nenhuma entrega atribuída a você ainda. Quando o restaurante atribuir um pedido, ele aparece aqui.':papel==='consumidor'?'Você ainda não fez pedidos com esta conta. Veja os cardápios dos restaurantes e peça pelo site ou WhatsApp.':'Nenhum pedido ainda. Pedidos do cardápio online e do WhatsApp aparecem aqui em tempo real.')+'</p>'+(papel==='consumidor'?'<p style="text-align:center"><a class="btn primary" style="width:auto" href="/cardapios">Ver cardápios</a></p>':'');return;}
 lista.innerHTML=d.pedidos.map(p=>cardPedido(p)).join('');
 lista.querySelectorAll('[data-acao]').forEach(b=>b.addEventListener('click',()=>acao(b)));
}
function cardPedido(p){
 const itens=(p.linhas||[]).map(l=>'<li>'+l.quantidade+'× '+esc(l.nome)+(l.tamanho?' ('+esc(l.tamanho)+')':'')+' — '+brl(l.totalCentavos)+'</li>').join('');
 let acoes='';
 if(papel==='restaurante'){
   const prox={aguardando_pagamento:['aceito','Aceitar pedido'],aceito:['preparo','Começar preparo'],preparo:['saiu_entrega','Saiu para entrega'],saiu_entrega:['entregue','Marcar entregue']}[p.status];
   if(prox)acoes+='<button class="primary" style="width:auto;margin:0" data-acao="status" data-id="'+p.id+'" data-status="'+prox[0]+'">'+prox[1]+'</button>';
   if(!['entregue','cancelado'].includes(p.status)&&entregadores.length)
     acoes+='<select id="mb-'+p.id+'">'+entregadores.map(m=>'<option value="'+m.id+'"'+(m.id===(p.entregadorId||p.motoboyId)?' selected':'')+'>'+esc(m.nome)+'</option>').join('')+'</select><button class="ghost" data-acao="entregador" data-id="'+p.id+'">Atribuir entregador</button>';
 }
 if(papel==='entregador'){
   if(p.status==='preparo')acoes+='<button class="primary" style="width:auto;margin:0" data-acao="sair" data-id="'+p.id+'">Retirei — sair para entrega</button>';
   if(p.status==='saiu_entrega')acoes+='<button class="primary" style="width:auto;margin:0" data-acao="entregue" data-id="'+p.id+'">Confirmar entrega</button>';
 }
 return '<article class="pedido"><div class="topo"><strong>'+esc(p.nomeRestaurante||'Pedido')+' · '+brl(p.totalCentavos)+'</strong><span class="status">'+(STATUS[p.status]||p.status)+'</span></div>'
  +'<p>'+new Date(p.criadoEm).toLocaleString('pt-BR')+(p.nomeCliente?' · '+esc(p.nomeCliente):'')+(p.telefone?' · '+esc(p.telefone):'')+'</p>'
  +'<ul>'+itens+'</ul><p>Entrega: '+esc(p.endereco||'')+(p.bairro?' — '+esc(p.bairro):'')+((p.entregadorNome||p.motoboyNome)?' · Entregador: '+esc(p.entregadorNome||p.motoboyNome):'')+'</p>'
  +(acoes?'<div class="acoes">'+acoes+'</div>':'')+'</article>';
}
async function acao(b){
 b.disabled=true;
 let url,corpo={};
 if(b.dataset.acao==='status'){url='/api/painel/restaurante/pedidos/'+b.dataset.id+'/status';corpo={status:b.dataset.status};}
 else if(b.dataset.acao==='entregador'){url='/api/painel/restaurante/pedidos/'+b.dataset.id+'/atribuir-entregador';corpo={entregadorId:document.getElementById('mb-'+b.dataset.id).value};}
 else{url='/api/painel/entregador/pedidos/'+b.dataset.id+'/'+b.dataset.acao;}
 const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(corpo)});
 if(r.ok)carregar();else{b.disabled=false;alert('Não foi possível concluir. Atualize a página e tente de novo.');}
}
document.getElementById('sair').addEventListener('click',async()=>{await fetch('/api/auth/logout',{method:'POST'});location.href='/login/'+papel;});
carregar();setInterval(carregar,30000);
</script>` });
}

module.exports = { paginaLogin, paginaCadastro, paginaPainel, PAPEIS_UI };
