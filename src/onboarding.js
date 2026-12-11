'use strict';
// Página de configurações do restaurante (pt-BR).
// Nunca exibe chaves salvas nem credenciais: só indica se estão configuradas.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function paginaConfiguracoes(cfg, { evolutionConfigurada = false } = {}) {
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Configurações — ${esc(cfg.nome)} | FoodFlow</title>
<style>
:root{color-scheme:light}
*{box-sizing:border-box}
body{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;max-width:760px;margin:0 auto;padding:32px 20px 56px;line-height:1.55;color:#26221f;background:#f7f6f3}
header{margin-bottom:8px}.marca{font-size:12px;font-weight:700;letter-spacing:.28em;text-transform:uppercase;color:#c9a35c}
h1{font-family:Georgia,serif;font-weight:500;font-size:32px;margin:6px 0 4px}h2{font-size:17px;margin:0 0 10px}
.sub{color:#52606d;margin:0 0 24px}
section{background:#fff;border:1px solid #ece7df;border-radius:20px;padding:24px 26px;margin:16px 0;box-shadow:0 10px 34px rgba(60,35,20,.06)}
label{display:block;margin:14px 0 5px;font-weight:600;font-size:14px}
input,textarea{width:100%;padding:11px 12px;border:1px solid #c3ccd6;border-radius:9px;font:inherit;background:#fff}
input:focus,textarea:focus{outline:2px solid rgba(200,16,46,.35);outline-offset:1px;border-color:transparent}
button{background:linear-gradient(135deg,#c8102e,#8f0b21);border-radius:999px;color:#fff;border:0;padding:12px 22px;border-radius:9px;font:inherit;font-weight:600;cursor:pointer;margin-top:18px}
button:hover{filter:brightness(1.07)}
ol{margin:8px 0;padding-left:20px}.estado{margin:12px 0 0;color:#52606d}
.ok{color:#137333;font-weight:600}.aviso{color:#9a3412;font-weight:600}
a{color:#a3162c}#msg{font-weight:600;min-height:1.4em}
.qr-caixa{display:flex;flex-direction:column;align-items:center;gap:14px;padding:26px 18px;border:1px solid #ece7df;border-radius:20px;background:linear-gradient(180deg,#fffdf9,#faf6ee);text-align:center}
.qr-caixa img{width:min(280px,80vw);aspect-ratio:1;border-radius:16px;box-shadow:0 18px 44px rgba(60,35,20,.16);background:#fff;padding:10px}
.qr-estado{font-size:13px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:#c9a35c}
.qr-estado.conectado{color:#137333}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:0 16px}@media(max-width:640px){.grid2{grid-template-columns:1fr}}
.check{display:flex;align-items:center;gap:9px;font-weight:600;margin:16px 0 0}.check input{width:auto;accent-color:#c8102e}
.produto{display:flex;gap:14px;align-items:center;border:1px solid #ece7df;border-radius:16px;padding:14px;margin:10px 0;background:#fffdf9}
.produto img{width:64px;height:64px;object-fit:cover;border-radius:12px;flex:none;background:#f3ead9}
.produto .info{flex:1;min-width:0}.produto b{display:block}.produto small{color:#7a7269}
.produto .acoes{display:flex;gap:6px;flex:none}.produto .acoes button{margin:0;padding:8px 14px;font-size:13px}
button.secundario{background:#fff;color:#26221f;border:1.5px solid #e3d9c8;box-shadow:none}
.erro-campo{color:#9a3412;font-size:13.5px;font-weight:600;margin:6px 0 0}
details{margin-top:16px}summary{cursor:pointer;font-weight:700;color:#8f0b21}
#foto-preview{max-width:220px;border-radius:16px;margin-top:12px;box-shadow:0 14px 34px rgba(60,35,20,.16)}
footer{color:#7a8794;font-size:13px;margin-top:24px;text-align:center}
</style></head><body>
<header><div class="marca">FoodFlow</div>
<h1>Configurações do ${esc(cfg.nome)}</h1>
<p class="sub">Pagamentos, atendimento e cardápio do seu restaurante em um só lugar. Suas chaves são armazenadas de forma cifrada e nunca são exibidas nesta página. <a href="/cardapio/${esc(cfg.tenantId)}" target="_blank" rel="noopener">Ver cardápio público</a></p></header>

<section>
<h2>1. Receber pagamentos dos pedidos</h2>
<ol>
<li>Acesse <a href="https://dashboard.stripe.com/apikeys" target="_blank" rel="noopener">dashboard.stripe.com/apikeys</a> e entre na sua conta Stripe (ou crie uma gratuitamente).</li>
<li>Em <strong>Chaves de API</strong>, copie a sua <strong>chave secreta</strong>.</li>
<li>Cole no campo abaixo e salve. O valor dos pedidos é depositado diretamente na sua conta Stripe.</li>
</ol>
<p class="estado">${cfg.stripeConfigurada ? `<span class="ok">Configurada</span> (${esc(cfg.stripeDica)})` : '<span class="aviso">Ainda não configurada</span> — sem ela, os pedidos seguem sem pagamento online.'}</p>
<label for="stripe">Chave secreta da Stripe</label>
<input id="stripe" type="password" placeholder="Cole a chave aqui" autocomplete="off" spellcheck="false">
</section>

<section>
<h2>2. Inteligência artificial</h2>
<p>${cfg.openaiConfigurada ? 'Você usa a sua própria chave OpenAI e não consome créditos FoodFlow.' : 'Sem chave própria, o atendimento consome créditos FoodFlow.'} Para usar a sua chave, gere uma em <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener">platform.openai.com/api-keys</a> e cole abaixo.</p>
<p class="estado">${cfg.openaiConfigurada ? `<span class="ok">Configurada</span> (${esc(cfg.openaiDica)})` : 'Usando créditos FoodFlow.'}</p>
<label for="openai">Chave OpenAI (opcional)</label>
<input id="openai" type="password" placeholder="Cole a chave aqui" autocomplete="off" spellcheck="false">
</section>

<section>
<h2>3. Como o agente atende</h2>
<label for="nome">Nome do restaurante</label><input id="nome" value="${esc(cfg.nome)}">
<label for="tom">Tom de voz</label><input id="tom" value="${esc(cfg.tom)}">
<label for="abre">Abre às (hora)</label><input id="abre" type="number" min="0" max="23" value="${cfg.horario?.abre ?? 18}">
<label for="fecha">Fecha às (hora)</label><input id="fecha" type="number" min="0" max="23" value="${cfg.horario?.fecha ?? 23}">
<label for="whatsapp">ID do número WhatsApp (Meta)</label><input id="whatsapp" inputmode="numeric" placeholder="${cfg.whatsappConfigurado ? 'Configurado — cole para trocar' : 'phone_number_id da Meta'}">
<label for="regras">Regras especiais</label>
<textarea id="regras" rows="3" placeholder="Ex.: não fazemos entrega após as 22h">${esc(cfg.regras)}</textarea>
</section>

<section>
<h2>WhatsApp do restaurante — conectar por QR Code</h2>
<p>Escaneie o código com o WhatsApp do restaurante (Aparelhos conectados → Conectar aparelho) e o agente passa a atender nesse número.</p>
<div class="qr-caixa">
<div class="qr-estado" id="qr-estado">${evolutionConfigurada ? 'Pronto para conectar' : 'Aguardando configuração da plataforma'}</div>
<img id="qr-img" alt="QR Code para conectar o WhatsApp" hidden>
<p class="estado" id="qr-aviso">${evolutionConfigurada
  ? 'Informe o token de acesso do restaurante na seção Salvar e toque em Gerar QR Code.'
  : 'A conexão por QR Code ainda não foi liberada pela plataforma FoodFlow. Assim que for ativada, o código aparece aqui — nenhuma ação sua é necessária agora.'}</p>
${evolutionConfigurada ? '<button type="button" onclick="gerarQr()">Gerar QR Code</button>' : ''}
</div>
</section>

<section>
<h2>4. Cardápio — seus produtos</h2>
<p>Cadastre cada produto com foto, descrição, preço ou tamanhos, adicionais e grupos de opções. O que você salvar aqui é exatamente o que o cliente vê no cardápio público e o que o agente oferece no WhatsApp.</p>
<p class="estado">Itens cadastrados: <strong id="qtd-itens">${cfg.catalogoItens ?? 0}</strong> · <button type="button" class="secundario" onclick="carregarProdutos()">Carregar meus produtos</button></p>
<div id="lista-produtos"></div>
<h2 style="margin-top:26px" id="form-titulo">Novo produto</h2>
<input type="hidden" id="item-id">
<div class="grid2">
<div><label for="item-nome">Nome do produto *</label><input id="item-nome" placeholder="Ex.: Pizza Mussarela"></div>
<div><label for="item-categoria">Categoria *</label><input id="item-categoria" list="categorias" placeholder="Ex.: Pizzas"><datalist id="categorias"></datalist></div>
</div>
<label for="item-descricao">Descrição</label>
<textarea id="item-descricao" rows="2" placeholder="Ingredientes e detalhes reais do produto"></textarea>
<label for="item-foto">Foto (link da imagem)</label>
<input id="item-foto" placeholder="https://…" oninput="previewFoto()">
<img id="foto-preview" alt="Prévia da foto do produto" hidden>
<div class="grid2">
<div><label for="item-preco">Preço único (R$)</label><input id="item-preco" inputmode="decimal" placeholder="Ex.: 49,90"></div>
<div><label for="item-serve">Serve</label><input id="item-serve" placeholder="Ex.: 2 pessoas"></div>
</div>
<label for="item-tamanhos">Ou tamanhos/variações — um por linha: Nome;preço</label>
<textarea id="item-tamanhos" rows="3" placeholder="Pequena;39,90&#10;Grande;59,90"></textarea>
<label for="item-adicionais">Adicionais — um por linha: Nome;preço</label>
<textarea id="item-adicionais" rows="2" placeholder="Borda de catupiry;8,00&#10;Extra mussarela;6,00"></textarea>
<details><summary>Grupos de opções avançados (sabores, borda, ponto…)</summary>
<p class="estado">JSON com grupos: nome, min, max e opcoes (nome e preco ou precosPorTamanho). Use min maior que zero para escolha obrigatória.</p>
<textarea id="item-grupos" rows="5" spellcheck="false" placeholder='[{"nome":"Sabores","min":1,"max":2,"opcoes":[{"nome":"Mussarela","preco":45},{"nome":"Calabresa","preco":48}]}]'></textarea>
</details>
<div class="grid2">
<div><label for="item-ordem">Ordem no cardápio</label><input id="item-ordem" type="number" min="0" placeholder="Menor aparece primeiro"></div>
<div><label for="item-tempo">Tempo de preparo (min)</label><input id="item-tempo" type="number" min="1" placeholder="Ex.: 30"></div>
</div>
<label class="check"><input type="checkbox" id="item-disponivel" checked> Disponível para pedido</label>
<label class="check"><input type="checkbox" id="item-destaque"> Destaque da casa</label>
<p class="erro-campo" id="item-erro" role="alert"></p>
<button type="button" onclick="salvarProduto()">Salvar produto</button>
<button type="button" class="secundario" onclick="limparProduto()">Limpar formulário</button>
<details><summary>Importar vários produtos de uma vez (CSV ou JSON)</summary>
<p class="estado">CSV com cabeçalho <strong>nome;categoria;descricao;preco;imagem;disponivel;destaque</strong>, um produto por linha. Produtos com o mesmo nome são atualizados.</p>
<input type="file" id="import-arquivo" accept=".csv,.json,text/csv,application/json" onchange="lerArquivoImport()">
<textarea id="import-conteudo" rows="6" spellcheck="false" placeholder="nome;categoria;preco&#10;Pizza Mussarela;Pizzas;49,90"></textarea>
<button type="button" onclick="importarProdutos()">Importar produtos</button>
</details>
</section>

<section>
<h2>5. Salvar</h2>
<label for="apikey">Token de acesso do restaurante</label>
<input id="apikey" type="password" autocomplete="off" spellcheck="false" placeholder="Token recebido no cadastro">
<button type="button" onclick="salvar()">Salvar configurações</button>
<p id="msg" role="status"></p>
</section>
<footer>FoodFlow — atendimento e pedidos pelo WhatsApp</footer>
<script>
let qrTimer=null;
function qrHeaders(){return {'x-tenant-token':document.getElementById('apikey').value};}
async function gerarQr(){
  const estado=document.getElementById('qr-estado'),img=document.getElementById('qr-img'),aviso=document.getElementById('qr-aviso');
  estado.textContent='Gerando código…';
  const r=await fetch('/api/tenant/${esc(cfg.tenantId)}/whatsapp-qr/conectar',{method:'POST',headers:qrHeaders()});
  const d=await r.json().catch(()=>({}));
  if(!r.ok){estado.textContent='Não foi possível gerar';aviso.textContent=d.aviso||d.erro||'Confira o token de acesso do restaurante.';return;}
  if(d.qrBase64){img.src=d.qrBase64;img.hidden=false;estado.textContent='Escaneie com o WhatsApp';aviso.textContent='O código expira em poucos minutos. Depois de escanear, esta tela confirma a conexão.';}
  else{estado.textContent=d.estado==='conectado'?'Conectado':'Aguardando';aviso.textContent=d.aviso||'Verificando a conexão…';}
  clearInterval(qrTimer);qrTimer=setInterval(verQrStatus,4000);verQrStatus();
}
async function verQrStatus(){
  const r=await fetch('/api/tenant/${esc(cfg.tenantId)}/whatsapp-qr/status',{headers:qrHeaders()});
  const d=await r.json().catch(()=>({}));
  if(!r.ok)return;
  const estado=document.getElementById('qr-estado');
  if(d.estado==='conectado'){estado.textContent='WhatsApp conectado';estado.classList.add('conectado');
    document.getElementById('qr-img').hidden=true;
    document.getElementById('qr-aviso').textContent='Pronto: o agente já atende neste número.';
    clearInterval(qrTimer);}
  else if(d.estado==='conectando'){estado.textContent='Conectando…';}
}
async function salvar(){
  const corpo={nome:document.getElementById('nome').value,tom:document.getElementById('tom').value,
    regras:document.getElementById('regras').value,horario:{abre:Number(document.getElementById('abre').value),fecha:Number(document.getElementById('fecha').value)}};
  const w=document.getElementById('whatsapp').value.trim(); if(w) corpo.whatsappPhoneNumberId=w;
  const s=document.getElementById('stripe').value.trim(); if(s) corpo.stripeSecretKey=s;
  const o=document.getElementById('openai').value.trim(); if(o) corpo.openaiApiKey=o;
  const r=await fetch('/api/tenant/${esc(cfg.tenantId)}/configuracoes',{method:'POST',
    headers:{'Content-Type':'application/json','x-tenant-token':document.getElementById('apikey').value},
    body:JSON.stringify(corpo)});
  const d=await r.json().catch(()=>({}));
  document.getElementById('msg').textContent=r.ok?'Configurações salvas. Recarregue a página para conferir.':(d.aviso||d.erro||'Não foi possível salvar. Confira o token de acesso.');
  if(r.ok){document.getElementById('stripe').value='';document.getElementById('openai').value='';}
}
const $i=(id)=>document.getElementById(id);
const token=()=>({ 'Content-Type':'application/json','x-tenant-token':$i('apikey').value });
const brl=(c)=>'R$ '+(c/100).toFixed(2).replace('.',',');
let produtos=[];
function previewFoto(){const img=$i('foto-preview');const url=$i('item-foto').value.trim();
 img.hidden=!url;if(url)img.src=url;}
function linhasPreco(texto){return texto.split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{
 const [nome,...resto]=l.split(';');return {nome:nome.trim(),preco:(resto.join(';')||'').trim()};});}
async function carregarProdutos(){
 const r=await fetch('/api/tenant/${esc(cfg.tenantId)}/catalogo',{headers:token()});
 const d=await r.json().catch(()=>({}));
 if(!r.ok){$i('item-erro').textContent=d.erro==='catalogo_nao_cadastrado'?'Nenhum produto ainda: cadastre o primeiro abaixo.':'Confira o token de acesso do restaurante (seção 5) e tente de novo.';return;}
 produtos=d.catalogo.itens||[];
 $i('qtd-itens').textContent=produtos.length;
 $i('categorias').innerHTML=(d.catalogo.categorias||[]).map(c=>'<option value="'+c.nome.replace(/"/g,'&quot;')+'">').join('');
 $i('lista-produtos').innerHTML=produtos.map(p=>'<div class="produto">'+
  (p.imagem?'<img src="'+p.imagem.replace(/"/g,'&quot;')+'" alt="">':'')+
  '<div class="info"><b>'+p.nome.replace(/</g,'&lt;')+(p.destaque?' · Destaque':'')+'</b><small>'+
  p.tamanhos.map(t=>t.nome+' '+brl(t.precoCentavos)).join(' · ')+(p.disponivel?'':' · Esgotado')+'</small></div>'+
  '<div class="acoes"><button type="button" class="secundario" onclick="editarProduto(\''+p.id+'\')">Editar</button>'+
  '<button type="button" class="secundario" onclick="excluirProduto(\''+p.id+'\')">Excluir</button></div></div>').join('')
  ||'<p class="estado">Nenhum produto cadastrado ainda.</p>';
}
function editarProduto(id){const p=produtos.find(x=>x.id===id);if(!p)return;
 $i('form-titulo').textContent='Editar produto';$i('item-id').value=p.id;
 $i('item-nome').value=p.nome;$i('item-categoria').value=p.categoriaId;
 $i('item-descricao').value=p.descricao||'';$i('item-foto').value=p.imagem||'';previewFoto();
 $i('item-preco').value=p.tamanhos.length===1?(p.tamanhos[0].precoCentavos/100).toFixed(2).replace('.',','):'';
 $i('item-tamanhos').value=p.tamanhos.length>1?p.tamanhos.map(t=>t.nome+';'+(t.precoCentavos/100).toFixed(2).replace('.',',')).join('\n'):'';
 $i('item-adicionais').value=(p.adicionais||[]).map(a=>a.nome+';'+(a.precoCentavos/100).toFixed(2).replace('.',',')).join('\n');
 $i('item-grupos').value=p.gruposOpcoes?JSON.stringify(p.gruposOpcoes,null,1):'';
 $i('item-serve').value=p.serve||'';$i('item-ordem').value=p.ordem??'';
 $i('item-tempo').value=p.tempoPreparoMin||'';
 $i('item-disponivel').checked=p.disponivel!==false;$i('item-destaque').checked=!!p.destaque;
 $i('item-nome').scrollIntoView({behavior:'smooth',block:'center'});}
function limparProduto(){$i('form-titulo').textContent='Novo produto';
 ['item-id','item-nome','item-categoria','item-descricao','item-foto','item-preco','item-tamanhos','item-adicionais','item-grupos','item-serve','item-ordem','item-tempo'].forEach(id=>$i(id).value='');
 $i('item-disponivel').checked=true;$i('item-destaque').checked=false;$i('item-erro').textContent='';previewFoto();}
async function salvarProduto(){
 $i('item-erro').textContent='';
 const tamanhos=linhasPreco($i('item-tamanhos').value);
 let grupos;const gruposTexto=$i('item-grupos').value.trim();
 if(gruposTexto){try{grupos=JSON.parse(gruposTexto);}catch{$i('item-erro').textContent='Grupos de opções: JSON inválido, confira vírgulas e aspas.';return;}}
 const corpo={nome:$i('item-nome').value,categoria:$i('item-categoria').value||'geral',
  descricao:$i('item-descricao').value,imagem:$i('item-foto').value.trim()||undefined,
  serve:$i('item-serve').value||undefined,disponivel:$i('item-disponivel').checked,
  destaque:$i('item-destaque').checked,
  ...(tamanhos.length?{tamanhos}:{preco:$i('item-preco').value}),
  adicionais:linhasPreco($i('item-adicionais').value),
  ...(grupos?{gruposOpcoes:grupos}:{}),
  ...($i('item-ordem').value!==''?{ordem:Number($i('item-ordem').value)}:{}),
  ...($i('item-tempo').value!==''?{tempoPreparoMin:Number($i('item-tempo').value)}:{})};
 const id=$i('item-id').value;
 const r=await fetch('/api/tenant/${esc(cfg.tenantId)}/catalogo/itens'+(id?'/'+id:''),{
  method:id?'PUT':'POST',headers:token(),body:JSON.stringify(corpo)});
 const d=await r.json().catch(()=>({}));
 if(!r.ok){$i('item-erro').textContent=d.aviso||d.erro||'Não foi possível salvar. Confira o token de acesso.';return;}
 $i('msg').textContent='Produto salvo no cardápio.';limparProduto();carregarProdutos();
}
async function excluirProduto(id){
 if(!confirm('Excluir este produto do cardápio?'))return;
 const r=await fetch('/api/tenant/${esc(cfg.tenantId)}/catalogo/itens/'+id,{method:'DELETE',headers:token()});
 if(r.ok){$i('msg').textContent='Produto excluído.';carregarProdutos();}
 else $i('item-erro').textContent='Não foi possível excluir. Confira o token de acesso.';
}
function lerArquivoImport(){const f=$i('import-arquivo').files[0];if(!f)return;
 f.text().then(t=>{$i('import-conteudo').value=t;});}
async function importarProdutos(){
 const conteudo=$i('import-conteudo').value;
 const r=await fetch('/api/tenant/${esc(cfg.tenantId)}/catalogo/importar',{method:'POST',headers:token(),
  body:JSON.stringify({conteudo,modo:'mesclar'})});
 const d=await r.json().catch(()=>({}));
 if(!r.ok){$i('item-erro').textContent=d.aviso||d.erro||'Importação recusada: confira o conteúdo.';return;}
 $i('msg').textContent=d.importados+' produto(s) importado(s). Total no cardápio: '+d.totalItens+'.';
 carregarProdutos();
}
</script></body></html>`;
}
module.exports = { paginaConfiguracoes };
