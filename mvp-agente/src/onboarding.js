'use strict';
// Página intuitiva de configurações do restaurante (pt-BR).
// Nunca exibe chaves salvas: só indica se estão configuradas (dica mascarada).
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function paginaConfiguracoes(cfg) {
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Configurações — ${esc(cfg.nome)} | FoodFlow</title>
<style>body{font-family:system-ui,sans-serif;max-width:720px;margin:24px auto;padding:0 16px;line-height:1.5;color:#1a1a1a}
h1{font-size:22px}h2{font-size:17px;margin-top:28px}label{display:block;margin:12px 0 4px;font-weight:600}
input,textarea{width:100%;padding:10px;border:1px solid #bbb;border-radius:8px;box-sizing:border-box}
button{background:#e8590c;color:#fff;border:0;padding:12px 20px;border-radius:8px;font-size:16px;cursor:pointer;margin-top:16px}
.ok{color:#137333}.passo{background:#f6f6f6;border-radius:8px;padding:12px 16px}</style></head><body>
<h1>⚙️ Configurações do ${esc(cfg.nome)}</h1>
<p>${cfg.openaiConfigurada ? 'Você usa sua própria chave OpenAI: não consome créditos FoodFlow.' : 'Sem chave OpenAI própria, o atendimento consome créditos FoodFlow (saldo só aparece para você, autenticado).'}</p>

<h2>1) Receber pagamentos dos pedidos (sua Stripe)</h2>
<div class="passo"><ol>
<li>Abra <a href="https://dashboard.stripe.com/apikeys" target="_blank" rel="noopener">dashboard.stripe.com/apikeys</a> e faça login (ou crie sua conta Stripe grátis).</li>
<li>Em <strong>Chaves de API</strong>, copie a <strong>Chave secreta</strong> (começa com <code>sk_live_</code>; para testar, <code>sk_test_</code>).</li>
<li>Cole no campo abaixo e salve. O dinheiro dos pedidos cai direto na <strong>sua</strong> conta Stripe.</li>
</ol>
<p>Estado atual: ${cfg.stripeConfigurada ? `<span class="ok">✅ configurada (${esc(cfg.stripeDica)})</span>` : '⚠️ ainda não configurada — pedidos seguem sem pagamento online.'}</p></div>
<label>Sua chave secreta da Stripe</label>
<input id="stripe" type="password" placeholder="sk_live_..." autocomplete="off">

<h2>2) Inteligência artificial (opcional: sua chave OpenAI)</h2>
<div class="passo"><ol>
<li>Abra <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener">platform.openai.com/api-keys</a>.</li>
<li>Clique em <strong>Create new secret key</strong> e copie a chave (começa com <code>sk-</code>).</li>
<li>Cole abaixo: usando sua chave, você <strong>não consome créditos</strong> do FoodFlow.</li>
</ol>
<p>Estado atual: ${cfg.openaiConfigurada ? `<span class="ok">✅ configurada (${esc(cfg.openaiDica)})</span>` : 'usando créditos FoodFlow.'}</p></div>
<label>Sua chave OpenAI (opcional)</label>
<input id="openai" type="password" placeholder="sk-..." autocomplete="off">

<h2>3) Como o agente atende</h2>
<label>Nome do restaurante</label><input id="nome" value="${esc(cfg.nome)}">
<label>Tom de voz</label><input id="tom" value="${esc(cfg.tom)}">
<label>Regras especiais (ex.: não fazemos entrega após 22h)</label>
<textarea id="regras" rows="3">${esc(cfg.regras)}</textarea>
<h2>4) Cardápio</h2>
<p>Itens cadastrados: <strong>${cfg.catalogoItens ?? 0}</strong>. Adicione um item (nome e preço em reais):</p>
<label>Nome do item</label><input id="item-nome" placeholder="Ex.: Pizza Mussarela Grande">
<label>Preço (R$)</label><input id="item-preco" inputmode="decimal" placeholder="Ex.: 49,90">
<label>Categoria</label><input id="item-categoria" placeholder="Ex.: pizzas">
<button onclick="adicionarItem()">Adicionar item ao cardápio</button>
<h2>5) Salvar</h2>
<label>Seu token FoodFlow (recebido no cadastro)</label>
<input id="apikey" type="password" autocomplete="off" placeholder="ff_...">
<button onclick="salvar()">Salvar configurações</button>
<p id="msg"></p>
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
  document.getElementById('msg').textContent=r.ok?'✅ Salvo! Recarregue a página para conferir.':'❌ '+(d.aviso||d.erro||'erro ao salvar');
}
async function adicionarItem(){
  const preco=parseFloat(document.getElementById('item-preco').value.replace(',','.'));
  const corpo={nome:document.getElementById('item-nome').value,preco,
    categoria:document.getElementById('item-categoria').value||'geral'};
  const r=await fetch('/api/tenant/${esc(cfg.tenantId)}/catalogo/itens',{method:'POST',
    headers:{'Content-Type':'application/json','x-tenant-token':document.getElementById('apikey').value},
    body:JSON.stringify(corpo)});
  const d=await r.json().catch(()=>({}));
  document.getElementById('msg').textContent=r.ok?'✅ Item adicionado ao cardápio!':'❌ '+(d.aviso||d.erro||'erro ao adicionar item (confira o token)');
}
</script></body></html>`;
}
module.exports = { paginaConfiguracoes };
