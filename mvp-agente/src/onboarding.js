'use strict';
// Página de configurações do restaurante (pt-BR).
// Nunca exibe chaves salvas nem credenciais: só indica se estão configuradas.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function paginaConfiguracoes(cfg) {
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Configurações — ${esc(cfg.nome)} | FoodFlow</title>
<style>
:root{color-scheme:light}
*{box-sizing:border-box}
body{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;max-width:760px;margin:0 auto;padding:32px 20px 56px;line-height:1.55;color:#17202a;background:#f7f8fa}
header{margin-bottom:8px}.marca{font-size:13px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#c2410c}
h1{font-size:26px;margin:6px 0 4px}h2{font-size:17px;margin:0 0 10px}
.sub{color:#52606d;margin:0 0 24px}
section{background:#fff;border:1px solid #e3e8ee;border-radius:14px;padding:20px 22px;margin:16px 0}
label{display:block;margin:14px 0 5px;font-weight:600;font-size:14px}
input,textarea{width:100%;padding:11px 12px;border:1px solid #c3ccd6;border-radius:9px;font:inherit;background:#fff}
input:focus,textarea:focus{outline:2px solid #f97316;outline-offset:1px;border-color:transparent}
button{background:#ea580c;color:#fff;border:0;padding:12px 22px;border-radius:9px;font:inherit;font-weight:600;cursor:pointer;margin-top:18px}
button:hover{background:#c2410c}
ol{margin:8px 0;padding-left:20px}.estado{margin:12px 0 0;color:#52606d}
.ok{color:#137333;font-weight:600}.aviso{color:#9a3412;font-weight:600}
a{color:#c2410c}#msg{font-weight:600;min-height:1.4em}
footer{color:#7a8794;font-size:13px;margin-top:24px;text-align:center}
</style></head><body>
<header><div class="marca">FoodFlow</div>
<h1>Configurações do ${esc(cfg.nome)}</h1>
<p class="sub">Pagamentos, atendimento e cardápio do seu restaurante em um só lugar. Suas chaves são armazenadas de forma cifrada e nunca são exibidas nesta página.</p></header>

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
<label for="regras">Regras especiais</label>
<textarea id="regras" rows="3" placeholder="Ex.: não fazemos entrega após as 22h">${esc(cfg.regras)}</textarea>
</section>

<section>
<h2>4. Cardápio</h2>
<p>Itens cadastrados: <strong>${cfg.catalogoItens ?? 0}</strong>.</p>
<label for="item-nome">Nome do item</label><input id="item-nome" placeholder="Ex.: Pizza Mussarela Grande">
<label for="item-preco">Preço (R$)</label><input id="item-preco" inputmode="decimal" placeholder="Ex.: 49,90">
<label for="item-categoria">Categoria</label><input id="item-categoria" placeholder="Ex.: pizzas">
<button type="button" onclick="adicionarItem()">Adicionar item ao cardápio</button>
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
async function salvar(){
  const corpo={nome:document.getElementById('nome').value,tom:document.getElementById('tom').value,
    regras:document.getElementById('regras').value};
  const s=document.getElementById('stripe').value.trim(); if(s) corpo.stripeSecretKey=s;
  const o=document.getElementById('openai').value.trim(); if(o) corpo.openaiApiKey=o;
  const r=await fetch('/api/tenant/${esc(cfg.tenantId)}/configuracoes',{method:'POST',
    headers:{'Content-Type':'application/json','x-tenant-token':document.getElementById('apikey').value},
    body:JSON.stringify(corpo)});
  const d=await r.json().catch(()=>({}));
  document.getElementById('msg').textContent=r.ok?'Configurações salvas. Recarregue a página para conferir.':(d.aviso||d.erro||'Não foi possível salvar. Confira o token de acesso.');
  if(r.ok){document.getElementById('stripe').value='';document.getElementById('openai').value='';}
}
async function adicionarItem(){
  const preco=parseFloat(document.getElementById('item-preco').value.replace(',','.'));
  const corpo={nome:document.getElementById('item-nome').value,preco,
    categoria:document.getElementById('item-categoria').value||'geral'};
  const r=await fetch('/api/tenant/${esc(cfg.tenantId)}/catalogo/itens',{method:'POST',
    headers:{'Content-Type':'application/json','x-tenant-token':document.getElementById('apikey').value},
    body:JSON.stringify(corpo)});
  const d=await r.json().catch(()=>({}));
  document.getElementById('msg').textContent=r.ok?'Item adicionado ao cardápio.':(d.aviso||d.erro||'Não foi possível adicionar o item. Confira o token de acesso.');
}
</script></body></html>`;
}
module.exports = { paginaConfiguracoes };
