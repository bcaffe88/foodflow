'use strict';
// Página pública de cardápio com grupos de opções selecionáveis (estilo iFood).
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function paginaCardapio(perfil, catalogo) {
  const dados = JSON.stringify(catalogo).replace(/</g, '\\u003c');
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(perfil.nome)} — Cardápio</title>
<style>body{font-family:system-ui;margin:0;background:#faf7f2;color:#222}header{background:#7a1f1f;color:#fff;padding:20px}
main{max-width:760px;margin:auto;padding:16px}.item{background:#fff;border-radius:12px;padding:14px;margin:10px 0;box-shadow:0 1px 4px #0002}
button{background:#7a1f1f;color:#fff;border:0;border-radius:8px;padding:10px 16px;cursor:pointer}
select,input{padding:8px;border:1px solid #ccc;border-radius:8px;margin:4px 0;width:100%;box-sizing:border-box}
label{display:block;margin:6px 0}.preco{font-weight:700}</style></head><body>
<header><h1>${esc(perfil.nome)}</h1><p>Monte seu pedido</p></header><main id="app"></main>
<main><h2>Seu pedido</h2><div id="carrinho">Carrinho vazio</div>
<input id="telefone" placeholder="WhatsApp (com DDD)"><input id="endereco" placeholder="Endereço de entrega">
<input id="bairro" placeholder="Bairro" value="centro">
<button onclick="fechar()">Confirmar pedido</button><p id="msg"></p></main>
<script>
const CAT=${dados};const TENANT=${JSON.stringify(perfil.tenantId)};let cart=[];
const brl=c=>'R$ '+(c/100).toFixed(2).replace('.',',');
function precoItem(item,tamId,sel){let t=item.tamanhos.find(x=>x.id===tamId);let total=t.precoCentavos;
 for(const g of item.gruposOpcoes||[]){const ops=(sel[g.id]||[]).map(id=>g.opcoes.find(o=>o.id===id));
  const p=o=>o.precosPorTamanho?.[tamId]??o.precoCentavos??0;
  total+=g.regra==='fracionado'&&ops.length?Math.round(ops.reduce((s,o)=>s+p(o),0)/ops.length):ops.reduce((s,o)=>s+p(o),0);}return total;}
function render(){document.getElementById('app').innerHTML=CAT.categorias.map(c=>'<h2>'+c.nome+'</h2>'+
 CAT.itens.filter(i=>i.categoriaId===c.id&&i.disponivel).map(i=>'<div class="item"><b>'+i.nome+'</b><p>'+(i.descricao||'')+'</p>'+
 (i.imagem?'<img src="'+i.imagem+'" style="max-width:160px;border-radius:8px">':'')+
 '<label>Tamanho <select id="tam-'+i.id+'">'+i.tamanhos.map(t=>'<option value="'+t.id+'">'+t.nome+(t.precoCentavos?' — '+brl(t.precoCentavos):'')+'</option>').join('')+'</select></label>'+
 (i.gruposOpcoes||[]).map(g=>'<fieldset><legend>'+g.nome+(g.min?' (obrigatório)':'')+'</legend>'+
  g.opcoes.map(o=>'<label><input type="'+(g.max===1?'radio':'checkbox')+'" name="'+i.id+'-'+g.id+'" value="'+o.id+'" style="width:auto"> '+o.nome+'</label>').join('')+'</fieldset>').join('')+
 '<button onclick="add(\\''+i.id+'\\')">Adicionar</button></div>').join('')).join('');}
function add(id){const item=CAT.itens.find(i=>i.id===id);const tamId=document.getElementById('tam-'+id).value;const sel={};
 for(const g of item.gruposOpcoes||[]){sel[g.id]=[...document.querySelectorAll('input[name="'+id+'-'+g.id+'"]:checked')].map(e=>e.value);
  const max=g.maxPorTamanho?.[tamId]??g.max??99;
  if(sel[g.id].length<(g.min||0)||sel[g.id].length>max){alert('Selecione de '+(g.min||0)+' a '+max+' em '+g.nome);return;}}
 cart.push({itemId:id,tamanhoId:tamId,opcoes:sel,quantidade:1,nome:item.nome,preco:precoItem(item,tamId,sel)});mostrar();}
function mostrar(){document.getElementById('carrinho').innerHTML=cart.length?cart.map(l=>l.nome+' — '+brl(l.preco)).join('<br>')+
 '<p class="preco">Total: '+brl(cart.reduce((s,l)=>s+l.preco,0))+'</p>':'Carrinho vazio';}
async function fechar(){const r=await fetch('/api/cardapio/'+TENANT+'/pedido',{method:'POST',headers:{'Content-Type':'application/json'},
 body:JSON.stringify({telefone:document.getElementById('telefone').value,endereco:document.getElementById('endereco').value,
 bairro:document.getElementById('bairro').value,itens:cart,confirmado:true})});const j=await r.json();
 document.getElementById('msg').textContent=j.ok?'Pedido confirmado: '+j.pedido.id+' — '+brl(j.pedido.totalCentavos):'Erro: '+(j.erro||'tente novamente');}
render();
</script></body></html>`;
}
module.exports = { paginaCardapio };
