'use strict';
// Página inicial e marketplace do FoodFlow — produto para VENDER a vários
// restaurantes. Só afirma o que existe: cardápios reais cadastrados,
// WhatsApp por QR Code, catálogo administrável, pagamento na conta do
// restaurante e assinatura R$ 297/mês. Nenhum restaurante é "o" produto.
const esc = (s) => String(s ?? '').replace(/[&<>"]/g,
  (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const brl = (c) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const CSS = `:root{color-scheme:dark;--bg:#0c0a09;--panel:#171310;--line:#3a2f24;--gold:#d4af37;--gold2:#f2d98c;--text:#f7f1e5;--muted:#c9bda9}
*{box-sizing:border-box}body{margin:0;font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;background:radial-gradient(900px 500px at 80% -10%,#3a2a12 0,transparent 60%),var(--bg);color:var(--text)}
main{max-width:1080px;margin:0 auto;padding:28px 20px 56px}
nav{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap}
.logo{font-size:28px;font-weight:800;letter-spacing:.02em;color:var(--text);text-decoration:none}.logo span{color:var(--gold)}
.hero{padding:64px 0 36px;max-width:800px}
h1{font-size:clamp(38px,7vw,64px);line-height:1.02;margin:0 0 18px;font-weight:850}
h1 em{color:var(--gold);font-style:normal}
h2.sec{font-size:clamp(26px,4vw,36px);margin:44px 0 8px}
.lead{font-size:19px;line-height:1.65;color:var(--muted);margin:0 0 28px}
.sub{color:var(--muted);line-height:1.65;margin:0 0 20px;max-width:720px}
.actions{display:flex;flex-wrap:wrap;gap:12px}
a.btn{display:inline-block;text-decoration:none;border-radius:14px;padding:15px 22px;font-weight:750}
.primary{background:linear-gradient(135deg,var(--gold2),var(--gold));color:#201604}
.ghost{border:1px solid var(--line);color:var(--text);background:rgba(255,255,255,.03)}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px;margin-top:22px}
.card{background:linear-gradient(180deg,rgba(255,255,255,.045),rgba(255,255,255,.015));border:1px solid var(--line);border-radius:20px;padding:22px}
.card h3{font-size:18px;margin:0 0 9px}.card p{margin:0;color:var(--muted);line-height:1.6}
.rest{display:flex;flex-direction:column;gap:8px}
.rest img{width:100%;height:150px;object-fit:cover;border-radius:14px;border:1px solid var(--line)}
.meta{color:var(--gold2);font-size:14px;font-weight:650}
.price{margin-top:26px;display:flex;flex-wrap:wrap;justify-content:space-between;gap:18px;align-items:center;background:var(--panel);border:1px solid var(--line);border-radius:20px;padding:24px}
.price strong{font-size:34px;color:var(--gold2)}.price p{color:var(--muted);line-height:1.6;margin:6px 0 0;max-width:620px}
footer{color:#968a78;font-size:13px;margin-top:34px;line-height:1.6}
.vazio{border:1px dashed var(--line);border-radius:20px;padding:28px;color:var(--muted);line-height:1.7}`;

const nav = `<nav><a class="logo" href="/">Food<span>Flow</span></a>
<div style="display:flex;gap:8px;flex-wrap:wrap">
<a class="btn ghost" style="padding:10px 16px" href="/cardapios">Ver cardápios</a>
<a class="btn ghost" style="padding:10px 16px" href="/login/restaurante">Restaurante</a>
<a class="btn ghost" style="padding:10px 16px" href="/login/entregador">Entregador</a>
<a class="btn ghost" style="padding:10px 16px" href="/login/consumidor">Consumidor</a>
<a class="btn primary" style="padding:10px 16px" href="/cadastro/restaurante">Cadastrar restaurante</a>
</div></nav>`;

function cartaoRestaurante(r) {
  const meta = [r.cidade, r.avaliacao ? `Avaliação ${String(r.avaliacao).replace('.', ',')}` : null,
    r.pedidoMinimoCentavos ? `Mínimo ${brl(r.pedidoMinimoCentavos)}` : null,
    r.abreTexto].filter(Boolean).join(' · ');
  return `<article class="card rest">
${r.foto ? `<img src="${esc(r.foto)}" alt="${esc(r.nome)}" loading="lazy">` : ''}
<h3>${esc(r.nome)}</h3>
${meta ? `<p class="meta">${esc(meta)}</p>` : ''}
<p>${r.categorias?.length ? esc(r.categorias.join(' · ')) : `${r.totalItens} itens no cardápio`}</p>
<p style="margin-top:auto;padding-top:12px"><a class="btn primary" href="${esc(r.cardapioUrl)}">Ver cardápio</a></p>
</article>`;
}

function listaCardapios(restaurantes = []) {
  if (!restaurantes.length) {
    return `<div class="vazio">Os restaurantes cadastrados no FoodFlow aparecem aqui assim que publicam o cardápio.
    Tem um restaurante? <a href="/cadastro/restaurante" style="color:var(--gold2)">Cadastre o seu</a> e seja um deles.</div>`;
  }
  return `<div class="grid">${restaurantes.map(cartaoRestaurante).join('')}</div>`;
}

function paginaInicial(restaurantes = []) {
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>FoodFlow — Cardápios, WhatsApp e entregas para restaurantes</title>
<meta name="description" content="Veja os cardápios dos restaurantes no FoodFlow ou cadastre o seu restaurante: cardápio online, atendimento no WhatsApp e entregas em um só lugar.">
<style>${CSS}</style></head><body><main>
${nav}
<section class="hero">
<h1>Cardápio, WhatsApp e entregas. <em>Para o seu restaurante vender.</em></h1>
<p class="lead">O FoodFlow é a plataforma dos restaurantes da região: o cliente vê os cardápios e pede; o restaurante recebe, prepara e entrega — com atendimento no próprio WhatsApp.</p>
<div class="actions">
<a class="btn primary" href="/cardapios">Ver cardápios</a>
<a class="btn ghost" href="/cadastro/restaurante">Cadastrar meu restaurante — R$ 297/mês</a>
</div></section>
<section id="cardapios">
<h2 class="sec">Restaurantes no FoodFlow</h2>
<p class="sub">Escolha um restaurante e veja o cardápio completo, com preços e opções de montagem.</p>
${listaCardapios(restaurantes)}
<p style="margin-top:18px"><a class="btn ghost" href="/cardapios">Ver cardápios</a></p>
</section>
<section>
<h2 class="sec">Para o seu restaurante</h2>
<div class="grid">
<article class="card"><h3>Cardápio online próprio</h3><p>Produtos, fotos, tamanhos, sabores e adicionais organizados por categoria, com o link exclusivo da sua loja.</p></article>
<article class="card"><h3>WhatsApp por QR Code</h3><p>Conecte o número do restaurante nas configurações e o agente atende sabendo para qual estabelecimento trabalha.</p></article>
<article class="card"><h3>Catálogo sob seu controle</h3><p>Cadastro e edição de itens, preços e adicionais, com importação em lote para montar o cardápio sem retrabalho.</p></article>
<article class="card"><h3>Pagamento na sua conta</h3><p>Os pedidos dos clientes são pagos na conta Stripe do restaurante. A assinatura do FoodFlow é separada.</p></article>
</div></section>
<section class="grid">
<article class="card"><h3>Área do restaurante</h3><p>Fila de pedidos, cardápio, WhatsApp por QR Code e atribuição de entregadores.</p><p style="margin-top:14px"><a class="btn ghost" href="/login/restaurante">Entrar</a> <a class="btn ghost" href="/cadastro/restaurante">Criar conta</a></p></article>
<article class="card"><h3>Área do entregador</h3><p>Entregas atribuídas a você, com confirmação de saída e de entrega.</p><p style="margin-top:14px"><a class="btn ghost" href="/login/entregador">Entrar</a> <a class="btn ghost" href="/cadastro/entregador">Criar conta</a></p></article>
<article class="card"><h3>Área do consumidor</h3><p>Seus pedidos e o acompanhamento de cada entrega em um só lugar.</p><p style="margin-top:14px"><a class="btn ghost" href="/login/consumidor">Entrar</a> <a class="btn ghost" href="/cadastro/consumidor">Criar conta</a></p></article>
</section>
<section class="price"><div><strong>R$ 297/mês</strong>
<p>Assinatura do FoodFlow para o seu restaurante vender com cardápio online, WhatsApp e entregas. Depois do cadastro, você recebe o link exclusivo das configurações para conectar o WhatsApp, cadastrar o catálogo e configurar os pagamentos.</p></div>
<a class="btn primary" href="/cadastro/restaurante">Cadastrar meu restaurante</a></section>
<footer>FoodFlow · Cardápios, atendimento e entregas para restaurantes.</footer>
</main></body></html>`;
}

function paginaCardapios(restaurantes = []) {
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Ver cardápios — Restaurantes no FoodFlow</title>
<meta name="description" content="Todos os restaurantes cadastrados no FoodFlow: escolha um e veja o cardápio completo.">
<style>${CSS}</style></head><body><main>
${nav}
<section class="hero" style="padding:48px 0 8px">
<h1>Ver <em>cardápios</em></h1>
<p class="lead">Todos os restaurantes cadastrados no FoodFlow, em um só lugar. Escolha um e peça.</p>
</section>
${listaCardapios(restaurantes)}
<section class="price"><div><strong>Tem um restaurante?</strong>
<p>Entre para o FoodFlow por R$ 297/mês e apareça aqui com o seu cardápio, WhatsApp e entregas.</p></div>
<a class="btn primary" href="/cadastro/restaurante">Cadastrar meu restaurante</a></section>
<footer>FoodFlow · Cardápios, atendimento e entregas para restaurantes.</footer>
</main></body></html>`;
}

module.exports = { paginaInicial, paginaCardapios };
