'use strict';
// Página inicial pública do FoodFlow. Só afirma o que já existe em produção:
// cardápio por restaurante, catálogo administrável, WhatsApp por QR Code,
// pagamentos do restaurante na conta dele e assinatura da plataforma.
function paginaInicial() {
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>FoodFlow — Cardápio e atendimento para restaurantes</title>
<meta name="description" content="Cardápio online, catálogo administrável e atendimento no WhatsApp do seu restaurante.">
<style>
:root{color-scheme:dark;--bg:#0c0a09;--panel:#171310;--line:#3a2f24;--gold:#d4af37;--gold2:#f2d98c;--text:#f7f1e5;--muted:#c9bda9}
*{box-sizing:border-box}body{margin:0;font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;background:radial-gradient(900px 500px at 80% -10%,#3a2a12 0,transparent 60%),var(--bg);color:var(--text)}
main{max-width:1080px;margin:0 auto;padding:28px 20px 56px}
nav{display:flex;justify-content:space-between;align-items:center;gap:16px}
.logo{font-size:28px;font-weight:800;letter-spacing:.02em}.logo span{color:var(--gold)}
.badge{border:1px solid var(--line);border-radius:999px;padding:7px 12px;color:var(--gold2);font-size:13px}
.hero{padding:72px 0 44px;max-width:760px}
h1{font-size:clamp(38px,7vw,68px);line-height:1.02;margin:0 0 18px;font-weight:850}
h1 em{color:var(--gold);font-style:normal}
.lead{font-size:19px;line-height:1.65;color:var(--muted);margin:0 0 30px}
.actions{display:flex;flex-wrap:wrap;gap:12px}
a.btn{display:inline-block;text-decoration:none;border-radius:14px;padding:15px 22px;font-weight:750}
.primary{background:linear-gradient(135deg,var(--gold2),var(--gold));color:#201604}
.ghost{border:1px solid var(--line);color:var(--text);background:rgba(255,255,255,.03)}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px;margin-top:26px}
.card{background:linear-gradient(180deg,rgba(255,255,255,.045),rgba(255,255,255,.015));border:1px solid var(--line);border-radius:20px;padding:22px}
.card h2{font-size:18px;margin:0 0 9px}.card p{margin:0;color:var(--muted);line-height:1.6}
.price{margin-top:14px;display:flex;flex-wrap:wrap;justify-content:space-between;gap:18px;align-items:center;background:var(--panel);border:1px solid var(--line);border-radius:20px;padding:24px}
.price strong{font-size:34px;color:var(--gold2)} .price p{color:var(--muted);line-height:1.6;margin:6px 0 0;max-width:620px}
footer{color:#968a78;font-size:13px;margin-top:34px;line-height:1.6}
</style></head><body><main>
<nav><div class="logo">Food<span>Flow</span></div><div style="display:flex;gap:8px;flex-wrap:wrap">
<a class="btn ghost" style="padding:10px 16px" href="/login/restaurante">Restaurante</a>
<a class="btn ghost" style="padding:10px 16px" href="/login/motoboy">Motoboy</a>
<a class="btn ghost" style="padding:10px 16px" href="/login/consumidor">Consumidor</a>
<a class="btn primary" style="padding:10px 16px" href="/cadastro/restaurante">Cadastrar restaurante</a></div></nav>
<section class="hero">
<h1>Seu cardápio, seu WhatsApp, <em>seu atendimento.</em></h1>
<p class="lead">O FoodFlow reúne o cardápio online do restaurante, o cadastro completo dos produtos e o agente de atendimento conectado ao WhatsApp do próprio estabelecimento.</p>
<div class="actions">
<a class="btn primary" href="/cardapio/wilson-pizza">Ver cardápio da Wilson Pizzas</a>
<a class="btn ghost" href="#como-funciona">Como funciona</a>
</div></section>
<section class="grid" id="como-funciona">
<article class="card"><h2>Cardápio do restaurante</h2><p>Produtos, fotos, tamanhos, sabores e adicionais organizados por categoria, com opções de montagem para o cliente.</p></article>
<article class="card"><h2>WhatsApp por QR Code</h2><p>Cada restaurante conecta o próprio número nas configurações e o agente atende sabendo para qual estabelecimento trabalha.</p></article>
<article class="card"><h2>Catálogo sob seu controle</h2><p>Cadastro e edição de itens, preços e adicionais, com importação em lote para montar o cardápio sem retrabalho.</p></article>
<article class="card"><h2>Pagamento na sua conta</h2><p>Os pedidos dos clientes são pagos na conta Stripe do restaurante. A assinatura do FoodFlow é separada.</p></article>
</section>
<section class="grid">
<article class="card"><h2>Área do restaurante</h2><p>Fila de pedidos, cardápio, WhatsApp por QR Code e atribuição de motoboys.</p><p style="margin-top:14px"><a class="btn ghost" href="/login/restaurante">Entrar</a> <a class="btn ghost" href="/cadastro/restaurante">Criar conta</a></p></article>
<article class="card"><h2>Área do motoboy</h2><p>Entregas atribuídas a você, com confirmação de saída e de entrega.</p><p style="margin-top:14px"><a class="btn ghost" href="/login/motoboy">Entrar</a> <a class="btn ghost" href="/cadastro/motoboy">Criar conta</a></p></article>
<article class="card"><h2>Área do consumidor</h2><p>Seus pedidos e o acompanhamento de cada entrega em um só lugar.</p><p style="margin-top:14px"><a class="btn ghost" href="/login/consumidor">Entrar</a> <a class="btn ghost" href="/cadastro/consumidor">Criar conta</a></p></article>
</section>
<section class="price"><div><strong>R$ 297/mês</strong><p>Assinatura do FoodFlow. Depois do cadastro, o restaurante recebe o link exclusivo das configurações para conectar o WhatsApp, cadastrar o catálogo e configurar os pagamentos.</p></div>
<a class="btn primary" href="/cadastro/restaurante">Cadastrar meu restaurante</a></section>
<footer>FoodFlow · Cardápio e atendimento para restaurantes. A Wilson Pizzas Forno a Lenha, em Ouricuri, já atende pelo FoodFlow: <a href="/cardapio/wilson-pizza" style="color:var(--gold2)">ver cardápio</a>.</footer>
</main></body></html>`;
}
module.exports = { paginaInicial };
