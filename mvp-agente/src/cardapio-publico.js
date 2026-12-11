'use strict';
// Página pública de cardápio — modelo FoodFlow (claro, cards, abas) com
// montagem de opções em folha flutuante premium (modal / bottom-sheet).
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function paginaCardapio(perfil, catalogo) {
  const dados = JSON.stringify(catalogo).replace(/</g, '\\u003c');
  const nome = esc(perfil.nome);
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${nome} — Cardápio</title>
<meta name="description" content="Cardápio de ${nome}${catalogo.cidade?' — '+esc(catalogo.cidade):''}.">
<meta name="theme-color" content="#7a1020">
<style>
:root{--bg:#f7f6f3;--card:#fff;--ink:#26221f;--muted:#7a7269;--line:#ece7df;--red:#c8102e;--red2:#8f0b21;--gold:#c9a35c;--shadow:0 18px 50px rgba(60,35,20,.14);--r:20px}
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--bg);color:var(--ink);font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased}
header.top{position:sticky;top:0;z-index:50;background:rgba(255,255,255,.88);backdrop-filter:blur(14px);border-bottom:1px solid var(--line)}
.top-in{max-width:1180px;margin:auto;padding:14px 20px;display:flex;justify-content:space-between;align-items:center;gap:16px}
.brand{font-family:Georgia,'Times New Roman',serif;font-size:22px;letter-spacing:.02em}.brand small{display:block;font-family:Inter,system-ui,sans-serif;font-size:11px;letter-spacing:.22em;text-transform:uppercase;color:var(--gold);margin-top:2px}
.cart-btn{position:relative;border:1px solid var(--line);background:#fff;border-radius:999px;padding:10px 18px;font-weight:600;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.06)}
.cart-btn b{background:var(--red);color:#fff;border-radius:999px;padding:1px 8px;margin-left:6px;font-size:12px}
.hero{background:linear-gradient(160deg,#3d0a10 0%,#7a1020 55%,#a3162c 100%);color:#fff;overflow:hidden;position:relative}
.hero:after{content:"";position:absolute;inset:auto -10% -55% auto;width:520px;height:520px;border-radius:50%;background:radial-gradient(circle,rgba(201,163,92,.35),transparent 65%)}
.hero-in{max-width:1180px;margin:auto;padding:64px 20px 56px;position:relative;z-index:1}
.hero .kicker{letter-spacing:.3em;text-transform:uppercase;font-size:11px;color:#e8c98a}
.hero h1{font-family:Georgia,'Times New Roman',serif;font-weight:500;font-size:clamp(36px,6vw,58px);line-height:1.05;margin:14px 0 10px;max-width:640px}
.hero p{color:rgba(255,255,255,.85);font-size:17px;margin:0;max-width:520px}
nav.tabs{position:sticky;top:65px;z-index:40;background:rgba(247,246,243,.92);backdrop-filter:blur(12px);border-bottom:1px solid var(--line)}
.tabs-in{max-width:1180px;margin:auto;padding:12px 20px;display:flex;gap:8px;overflow-x:auto;scrollbar-width:none}.tabs-in::-webkit-scrollbar{display:none}
.tab{white-space:nowrap;border:1px solid var(--line);background:#fff;color:var(--ink);border-radius:999px;padding:9px 18px;font-size:14px;font-weight:600;cursor:pointer;transition:.2s}
.tab.on{background:var(--ink);color:#fff;border-color:var(--ink)}
main{max-width:1180px;margin:auto;padding:8px 20px 130px}
section.cat{padding-top:34px}section.cat h2{font-family:Georgia,serif;font-weight:500;font-size:28px;margin:0 0 4px}
section.cat .sub{color:var(--muted);font-size:14px;margin:0 0 18px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:20px}
.card{background:var(--card);border:1px solid var(--line);border-radius:var(--r);overflow:hidden;cursor:pointer;transition:transform .25s,box-shadow .25s;display:flex;flex-direction:column}
.card:hover{transform:translateY(-4px);box-shadow:var(--shadow)}
.card .ph{aspect-ratio:16/9;background:linear-gradient(140deg,#f3ead9,#e9dcc3);overflow:hidden}
.card .ph img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .4s}.card:hover .ph img{transform:scale(1.05)}
.card .bd{padding:20px;display:flex;flex-direction:column;flex:1}
.card h3{margin:0 0 6px;font-size:17px}.card p{margin:0 0 16px;color:var(--muted);font-size:14px;line-height:1.5;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.card .ft{margin-top:auto;display:flex;justify-content:space-between;align-items:center}
.from{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted)}.price{font-size:21px;font-weight:800;color:var(--red)}
.plus{width:46px;height:46px;border-radius:50%;border:0;background:var(--red);color:#fff;font-size:24px;line-height:1;cursor:pointer;box-shadow:0 8px 20px rgba(200,16,46,.35);transition:.2s}.plus:hover{background:var(--red2);transform:scale(1.06)}
.scrim{position:fixed;inset:0;background:rgba(28,16,12,.55);backdrop-filter:blur(6px);z-index:80;opacity:0;pointer-events:none;transition:opacity .3s}
.scrim.open{opacity:1;pointer-events:auto}
.sheet{position:fixed;z-index:90;left:50%;bottom:0;transform:translate(-50%,105%);width:min(640px,100%);max-height:92dvh;background:#fff;border-radius:28px 28px 0 0;box-shadow:0 -20px 70px rgba(0,0,0,.35);display:flex;flex-direction:column;transition:transform .38s cubic-bezier(.32,.72,.24,1)}
.sheet.open{transform:translate(-50%,0)}
@media(min-width:700px){.sheet{bottom:50%;transform:translate(-50%,60%);border-radius:28px;opacity:0}.sheet.open{transform:translate(-50%,50%);opacity:1}}
.grab{width:44px;height:5px;border-radius:99px;background:#ddd3c4;margin:12px auto 0;flex:none}
.sheet-hd{padding:16px 26px 6px;display:flex;justify-content:space-between;gap:16px;align-items:flex-start}
.sheet-hd h3{font-family:Georgia,serif;font-weight:500;font-size:26px;margin:0}
.sheet-hd p{color:var(--muted);margin:6px 0 0;font-size:14px;line-height:1.5}
.x{flex:none;width:38px;height:38px;border-radius:50%;border:1px solid var(--line);background:#fff;font-size:17px;cursor:pointer}
.sheet-bd{overflow-y:auto;padding:10px 26px 20px}
.grp{margin:22px 0 0}.grp h4{margin:0 0 4px;font-size:15px}.grp .hint{color:var(--muted);font-size:13px;margin:0 0 12px}
.opts{display:grid;gap:10px}.opts.cols{grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}
.opt{display:flex;justify-content:space-between;align-items:center;gap:12px;border:1.5px solid var(--line);border-radius:16px;padding:14px 16px;cursor:pointer;transition:.18s;background:#fff;text-align:left;font:inherit;width:100%}
.opt:hover{border-color:#d8c9ae}.opt.sel{border-color:var(--red);background:#fff7f7;box-shadow:0 6px 18px rgba(200,16,46,.10)}
.opt .nm{font-weight:600;font-size:15px}.opt .ds{display:block;color:var(--muted);font-size:12.5px;font-weight:400;margin-top:2px;line-height:1.4}
.opt .pr{color:var(--red);font-weight:700;white-space:nowrap;font-size:14px}
.dot{flex:none;width:22px;height:22px;border-radius:50%;border:2px solid #d9d0bf;display:grid;place-items:center;color:#fff;font-size:13px}
.opt.sel .dot{background:var(--red);border-color:var(--red)}.opt.sel .dot:after{content:"✓"}
.sheet-ft{flex:none;padding:16px 26px calc(18px + env(safe-area-inset-bottom));border-top:1px solid var(--line);background:rgba(255,255,255,.96);display:flex;gap:14px;align-items:center}
.qty{display:flex;align-items:center;gap:4px;border:1.5px solid var(--line);border-radius:999px;padding:4px}
.qty button{width:38px;height:38px;border-radius:50%;border:0;background:#f6f1e8;font-size:19px;cursor:pointer}.qty b{min-width:26px;text-align:center}
.cta{flex:1;border:0;border-radius:999px;background:linear-gradient(135deg,var(--red),var(--red2));color:#fff;padding:17px 22px;font-size:16px;font-weight:700;cursor:pointer;display:flex;justify-content:space-between;box-shadow:0 12px 28px rgba(200,16,46,.35);transition:.2s}
.cta:hover{filter:brightness(1.07)}.cta:disabled{opacity:.45;box-shadow:none;cursor:not-allowed}
.bar{position:fixed;left:50%;bottom:calc(18px + env(safe-area-inset-bottom));transform:translate(-50%,140%);z-index:70;width:min(560px,calc(100% - 32px));transition:transform .38s cubic-bezier(.32,.72,.24,1)}
.bar.show{transform:translate(-50%,0)}
.bar button{width:100%;border:0;border-radius:999px;background:var(--ink);color:#fff;padding:18px 26px;font-size:16px;font-weight:700;cursor:pointer;display:flex;justify-content:space-between;box-shadow:0 18px 44px rgba(0,0,0,.35)}
.line{display:flex;justify-content:space-between;gap:14px;padding:14px 0;border-bottom:1px solid var(--line)}
.line .ds{color:var(--muted);font-size:13px;margin-top:3px;line-height:1.45}
.rm{border:0;background:none;color:var(--red);cursor:pointer;font-weight:600;padding:0;margin-top:6px}
.field{width:100%;border:1.5px solid var(--line);border-radius:14px;padding:15px 16px;font:inherit;margin-top:12px;background:#fff}
.field:focus{outline:2px solid rgba(200,16,46,.35);border-color:var(--red)}
.msg{padding:0 26px 18px;color:var(--red2);font-weight:600}.msg:empty{display:none}
.badge-destaque{display:inline-block;background:linear-gradient(135deg,#c9a35c,#a9823f);color:#fff;font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;border-radius:999px;padding:4px 10px;margin-bottom:8px}.esgotado{opacity:.55}.esgotado .plus{background:#b9b0a1;box-shadow:none}.meta{color:var(--muted);font-size:13px;margin:-8px 0 14px}.busca{max-width:1180px;margin:18px auto 0;padding:0 20px}.busca input{width:100%;border:1.5px solid var(--line);border-radius:999px;padding:15px 22px;font:inherit;background:#fff;box-shadow:0 6px 20px rgba(60,35,20,.06)}footer{text-align:center;color:var(--muted);font-size:13px;padding:0 20px 40px}
</style></head><body>
<header class="top"><div class="top-in">
<div class="brand">${nome}<small>Cardápio online</small></div>
<button class="cart-btn" onclick="abrirCarrinho()">Sacola<b id="badge">0</b></button>
</div></header>
<div class="hero"><div class="hero-in">
<div class="kicker">${esc(catalogo.cidade || '')}</div>
<h1>${nome}</h1><p>${[catalogo.avaliacao?'Avaliação '+String(catalogo.avaliacao).replace('.',',')+' no iFood':'',catalogo.pedidoMinimoCentavos?'Pedido mínimo R$ '+(catalogo.pedidoMinimoCentavos/100).toFixed(2).replace('.',','):'',catalogo.abreTexto||''].filter(Boolean).join(' · ')}</p>
</div></div>
<div class="busca"><input id="busca" type="search" placeholder="Buscar no cardápio" oninput="render(this.value)"></div>
<nav class="tabs"><div class="tabs-in" id="tabs"></div></nav>
<main id="app"></main>
<footer>${nome}${catalogo.cidade?' · '+esc(catalogo.cidade):''} · <a href="/login/consumidor">Entrar</a> · <a href="/painel/consumidor">Meus pedidos</a></footer>
<div class="bar" id="bar"><button onclick="abrirCarrinho()"><span id="bar-qtd"></span><span id="bar-total"></span></button></div>
<div class="scrim" id="scrim" onclick="fecharFolhas()"></div>
<div class="sheet" id="sheet" role="dialog" aria-modal="true"></div>
<div class="sheet" id="checkout" role="dialog" aria-modal="true"></div>
<script>
const CAT=${dados};const TENANT=${JSON.stringify(perfil.tenantId)};let cart=[];let atual=null;
const $=id=>document.getElementById(id);
const brl=c=>'R$ '+(c/100).toFixed(2).replace('.',',');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function precoOpcao(o,tamId){return o.precosPorTamanho?.[tamId]??o.precoCentavos??0}
function precoItem(item,tamId,sel){const t=item.tamanhos.find(x=>x.id===tamId);let total=t?t.precoCentavos:0;
 for(const g of item.gruposOpcoes||[]){const ops=(sel[g.id]||[]).map(id=>g.opcoes.find(o=>o.id===id)).filter(Boolean);
  total+=g.regra==='fracionado'&&ops.length?Math.round(ops.reduce((s,o)=>s+precoOpcao(o,tamId),0)/ops.length):ops.reduce((s,o)=>s+precoOpcao(o,tamId),0);}
 for(const id of sel.__adicionais||[]){const a=(item.adicionais||[]).find(x=>x.id===id);if(a)total+=a.precoCentavos;}return total;}
function precoMin(item){return Math.min(...item.tamanhos.filter(t=>t.disponivel!==false).map(t=>{let total=t.precoCentavos;
 for(const g of item.gruposOpcoes||[]){if(!(g.min>0))continue;const precos=g.opcoes.filter(o=>o.disponivel!==false).map(o=>precoOpcao(o,t.id)).sort((a,b)=>a-b);
  total+=g.regra==='fracionado'?Math.round(precos.slice(0,g.min).reduce((s,v)=>s+v,0)/Math.max(1,g.min)):precos.slice(0,g.min).reduce((s,v)=>s+v,0);}return total;}))}
function variaPreco(item){const ps=item.tamanhos.map(t=>t.precoCentavos);return Math.max(...ps)!==Math.min(...ps)||(item.gruposOpcoes||[]).some(g=>g.min>0)}
function render(busca=''){const termo=busca.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const cats=[...CAT.categorias].filter(c=>c.ativa!==false).sort((a,b)=>(a.ordem||0)-(b.ordem||0))
  .map(c=>({...c,itens:CAT.itens.filter(i=>i.categoriaId===c.id&&(!termo||(i.nome+' '+(i.descricao||'')+' '+(i.tags||[]).join(' ')).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes(termo)))
   .sort((a,b)=>((b.destaque?1:0)-(a.destaque?1:0))||((a.ordem||0)-(b.ordem||0)))}))
  .filter(c=>c.itens.length);
 $('tabs').innerHTML=cats.map((c,i)=>'<button class="tab'+(i===0?' on':'')+'" onclick="irPara(\''+c.id+'\',this)">'+esc(c.nome)+'</button>').join('');
 $('app').innerHTML=cats.length?cats.map(c=>'<section class="cat" id="cat-'+c.id+'"><h2>'+esc(c.nome)+'</h2>'+(c.descricao?'<p class="sub">'+esc(c.descricao)+'</p>':'')+'<div class="grid">'+
  c.itens.map(i=>{const disp=i.disponivel!==false;const meta=[i.serve?'Serve '+i.serve:'',i.tempoPreparoMin?i.tempoPreparoMin+' min':''].filter(Boolean).join(' · ');
   return '<article class="card'+(disp?'':' esgotado')+'" '+(disp?'onclick="abrirItem(\''+i.id+'\')"':'')+'>'+
   (i.imagem?'<div class="ph"><img loading="lazy" src="'+esc(i.imagem)+'" alt="'+esc(i.nome)+'" onerror="this.parentElement.remove()"></div>':'')+
   '<div class="bd">'+(i.destaque?'<span class="badge-destaque">Destaque da casa</span>':'')+'<h3>'+esc(i.nome)+'</h3>'+(i.descricao?'<p>'+esc(i.descricao)+'</p>':'')+(meta?'<div class="meta">'+esc(meta)+'</div>':'')+
   '<div class="ft"><div>'+(variaPreco(i)?'<div class="from">A partir de</div>':'')+'<div class="price">'+brl(precoMin(i))+'</div></div>'+
   (disp?'<button class="plus" aria-label="Adicionar '+esc(i.nome)+'">+</button>':'<span class="from">Esgotado</span>')+'</div></div></article>';}).join('')+'</div></section>').join('')
  :'<section class="cat"><p class="sub">Nenhum item encontrado para essa busca.</p></section>';
}
function irPara(id,el){document.querySelectorAll('.tab').forEach(t=>t.classList.remove('on'));el.classList.add('on');
 document.getElementById('cat-'+id)?.scrollIntoView({behavior:'smooth',block:'start'});}
function abrirItem(id){const item=CAT.itens.find(i=>i.id===id);if(!item)return;
 atual={item,tamId:item.tamanhos[0].id,sel:{},qtd:1};
 for(const g of item.gruposOpcoes||[])atual.sel[g.id]=[];atual.sel.__adicionais=[];
 desenharFolha();$('scrim').classList.add('open');$('sheet').classList.add('open');document.body.style.overflow='hidden';}
function maxGrupo(g){return g.maxPorTamanho?.[atual.tamId]??g.max??99}
function valido(){return (atual.item.gruposOpcoes||[]).every(g=>{const n=(atual.sel[g.id]||[]).length;return n>=(g.min||0)&&n<=maxGrupo(g);});}
function desenharFolha(){const {item}=atual;
 const tamanhos=item.tamanhos.length>1?'<div class="grp"><h4>Tamanho</h4><p class="hint">Escolha 1 opção</p><div class="opts cols">'+
  item.tamanhos.map(t=>'<button class="opt'+(t.id===atual.tamId?' sel':'')+'" onclick="setTam(\\''+t.id+'\\')"><span><span class="nm">'+esc(t.nome)+'</span>'+(t.descricao?'<span class="ds">'+esc(t.descricao)+'</span>':'')+'</span><span class="dot"></span></button>').join('')+'</div></div>':'';
 const grupos=(item.gruposOpcoes||[]).map(g=>{const max=maxGrupo(g);const n=(atual.sel[g.id]||[]).length;
  const hint=(g.min?'Obrigatório · ':'')+(max===1?'Escolha 1 opção':'Escolha até '+max+' · '+n+' de '+max+' selecionado'+(n===1?'':'s'));
  return '<div class="grp"><h4>'+esc(g.nome)+'</h4><p class="hint">'+hint+'</p><div class="opts'+(g.opcoes.length>8?' cols':'')+'">'+
  g.opcoes.filter(o=>o.disponivel!==false).map(o=>{const p=precoOpcao(o,atual.tamId);const sel=(atual.sel[g.id]||[]).includes(o.id);
   const rotulo=g.regra==='fracionado'&&p?brl(p):(p?'+ '+brl(p):'');
   return '<button class="opt'+(sel?' sel':'')+'" onclick="toggleOpcao(\\''+g.id+'\\',\\''+o.id+'\\')"><span><span class="nm">'+esc(o.nome)+'</span>'+(o.descricao?'<span class="ds">'+esc(o.descricao)+'</span>':'')+'</span>'+(rotulo?'<span class="pr">'+rotulo+'</span>':'')+'<span class="dot"></span></button>';}).join('')+'</div></div>';}).join('');
 const adicionais=(item.adicionais||[]).filter(a=>a.disponivel!==false).length?'<div class="grp"><h4>Adicionais</h4><p class="hint">Opcional</p><div class="opts">'+
  item.adicionais.filter(a=>a.disponivel!==false).map(a=>{const sel=(atual.sel.__adicionais||[]).includes(a.id);
   return '<button class="opt'+(sel?' sel':'')+'" onclick="toggleAdicional(\''+a.id+'\')"><span><span class="nm">'+esc(a.nome)+'</span>'+(a.descricao?'<span class="ds">'+esc(a.descricao)+'</span>':'')+'</span>'+(a.precoCentavos?'<span class="pr">+ '+brl(a.precoCentavos)+'</span>':'')+'<span class="dot"></span></button>';}).join('')+'</div></div>':'';
 const total=precoItem(item,atual.tamId,atual.sel)*atual.qtd;
 $('sheet').innerHTML='<div class="grab"></div><div class="sheet-hd"><div><h3>'+esc(item.nome)+'</h3>'+(item.descricao?'<p>'+esc(item.descricao)+'</p>':'')+'</div><button class="x" onclick="fecharFolhas()" aria-label="Fechar">✕</button></div>'+
 '<div class="sheet-bd">'+tamanhos+grupos+adicionais+'</div>'+
 '<div class="sheet-ft"><div class="qty"><button onclick="setQtd(-1)">−</button><b>'+atual.qtd+'</b><button onclick="setQtd(1)">+</button></div>'+
 '<button class="cta" '+(valido()?'':'disabled')+' onclick="adicionar()"><span>Adicionar</span><span>'+brl(total)+'</span></button></div>';}
function setTam(id){atual.tamId=id;
 for(const g of atual.item.gruposOpcoes||[]){const max=maxGrupo(g);if((atual.sel[g.id]||[]).length>max)atual.sel[g.id]=atual.sel[g.id].slice(0,max);}
 desenharFolha();}
function toggleOpcao(gid,oid){const g=atual.item.gruposOpcoes.find(x=>x.id===gid);const max=maxGrupo(g);let sel=atual.sel[gid]||[];
 if(sel.includes(oid))sel=sel.filter(x=>x!==oid);
 else if(max===1)sel=[oid];
 else if(sel.length<max)sel=[...sel,oid];
 atual.sel[gid]=sel;desenharFolha();}
function toggleAdicional(id){let sel=atual.sel.__adicionais||[];atual.sel.__adicionais=sel.includes(id)?sel.filter(x=>x!==id):[...sel,id];desenharFolha();}
function setQtd(d){atual.qtd=Math.max(1,Math.min(20,atual.qtd+d));desenharFolha();}
function nomesOpcoes(item,sel){const out=[];
 for(const g of item.gruposOpcoes||[]){const nomes=(sel[g.id]||[]).map(id=>g.opcoes.find(o=>o.id===id)?.nome).filter(Boolean);
  if(nomes.length)out.push(g.nome+': '+nomes.join(', '));}const ads=(sel.__adicionais||[]).map(id=>(item.adicionais||[]).find(a=>a.id===id)?.nome).filter(Boolean);if(ads.length)out.push('Adicionais: '+ads.join(', '));return out;}
function adicionar(){if(!valido())return;const {item}=atual;
 const tam=item.tamanhos.find(t=>t.id===atual.tamId);
 const opcoesLimpo=JSON.parse(JSON.stringify(atual.sel));const adicionaisSel=opcoesLimpo.__adicionais||[];delete opcoesLimpo.__adicionais;
 cart.push({itemId:item.id,tamanhoId:atual.tamId,adicionais:adicionaisSel,opcoes:opcoesLimpo,quantidade:atual.qtd,
  nome:item.nome+(item.tamanhos.length>1?' · '+tam.nome:''),detalhe:nomesOpcoes(item,atual.sel).join(' · '),
  preco:precoItem(item,atual.tamId,atual.sel)});
 fecharFolhas();atualizarBarra();}
function totalCarrinho(){return cart.reduce((s,l)=>s+l.preco*l.quantidade,0)}
function atualizarBarra(){const n=cart.reduce((s,l)=>s+l.quantidade,0);$('badge').textContent=n;
 $('bar').classList.toggle('show',n>0);
 $('bar-qtd').textContent='Ver sacola · '+n+(n===1?' item':' itens');$('bar-total').textContent=brl(totalCarrinho());}
function abrirCarrinho(){
 const linhas=cart.length?cart.map((l,i)=>'<div class="line"><div><b>'+l.quantidade+'× '+esc(l.nome)+'</b>'+(l.detalhe?'<div class="ds">'+esc(l.detalhe)+'</div>':'')+'<button class="rm" onclick="remover('+i+')">Remover</button></div><b>'+brl(l.preco*l.quantidade)+'</b></div>').join('')
  :'<p style="color:var(--muted)">Sua sacola está vazia.</p>';
 $('checkout').innerHTML='<div class="grab"></div><div class="sheet-hd"><div><h3>Sua sacola</h3><p>Confira e confirme seu pedido</p></div><button class="x" onclick="fecharFolhas()" aria-label="Fechar">✕</button></div>'+
 '<div class="sheet-bd">'+linhas+
 (cart.length?'<input class="field" id="telefone" placeholder="WhatsApp (com DDD)" autocomplete="tel">'+
 '<input class="field" id="endereco" placeholder="Endereço de entrega" autocomplete="street-address">'+
 '<input class="field" id="bairro" placeholder="Bairro">'+'<p style="color:var(--muted);font-size:13px;margin:12px 2px 0">Subtotal dos itens. A taxa de entrega é confirmada pelo restaurante.</p>':'')+'</div>'+
 '<p class="msg" id="msg"></p>'+
 (cart.length?'<div class="sheet-ft"><button class="cta" onclick="fechar()"><span>Enviar pedido</span><span>'+brl(totalCarrinho())+'</span></button></div>':'');
 $('scrim').classList.add('open');$('checkout').classList.add('open');document.body.style.overflow='hidden';}
function remover(i){cart.splice(i,1);atualizarBarra();abrirCarrinho();}
function fecharFolhas(){$('scrim').classList.remove('open');$('sheet').classList.remove('open');$('checkout').classList.remove('open');document.body.style.overflow='';}
async function fechar(){const r=await fetch('/api/cardapio/'+TENANT+'/pedido',{method:'POST',headers:{'Content-Type':'application/json'},
 body:JSON.stringify({telefone:$('telefone').value,endereco:$('endereco').value,bairro:$('bairro').value,itens:cart,confirmado:true})});
 const j=await r.json();
 $('msg').textContent=j.ok?'Pedido enviado: '+j.pedido.id+' — '+brl(j.pedido.totalCentavos):'Erro: '+(j.erro||'tente novamente');
 if(j.ok){cart=[];atualizarBarra();}}
document.addEventListener('keydown',e=>{if(e.key==='Escape')fecharFolhas();});
render();atualizarBarra();
</script></body></html>`;
}
module.exports = { paginaCardapio };
