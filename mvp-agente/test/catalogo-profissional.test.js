'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { normalizarCatalogo, importarLote } = require('../src/produto');
const { criarTenants } = require('../src/tenants');
const { criarPersistenciaMemoria } = require('../src/persistencia');
const { catalogoExemplo } = require('../src/catalogo');
const { catalogoWilson } = require('../src/cardapio-wilson');
const { paginaCardapio } = require('../src/cardapio-publico');
const { criarServidor } = require('../src/server');

const perfil = { tenantId: 'loja', nome: 'Loja', horario: { abre: 18, fecha: 23 }, catalogo: null };

test('modelo profissional: preserva foto, ordem, destaque, serve e metadados', () => {
  const r = normalizarCatalogo(perfil, { cidade: 'Ouricuri-PE', pedidoMinimoCentavos: 1500,
    categorias: [{ nome: 'Pizzas', descricao: 'Forno a lenha', ordem: 2 }],
    itens: [{ nome: 'Pizza Mussarela', categoria: 'Pizzas', descricao: 'Molho e mussarela',
      foto: 'https://exemplo.com/pizza.jpg', destaque: true, ordem: 1, serve: '2 pessoas',
      tempoPreparoMin: 30, tags: ['vegetariana'],
      tamanhos: [{ nome: 'Grande', preco: '59,90', precoOriginal: 69.9 }],
      adicionais: [{ nome: 'Borda', preco: 8 }],
      gruposOpcoes: [{ nome: 'Sabores', min: 1, max: 2, opcoes: [{ nome: 'Mussarela', preco: 0 }] }] }] });
  assert.equal(r.ok, true, JSON.stringify(r.erros));
  const i = r.catalogo.itens[0];
  assert.equal(i.imagem, 'https://exemplo.com/pizza.jpg');
  assert.equal(i.destaque, true); assert.equal(i.serve, '2 pessoas');
  assert.equal(i.tamanhos[0].precoCentavos, 5990);
  assert.equal(i.tamanhos[0].precoOriginalCentavos, 6990);
  assert.equal(r.catalogo.cidade, 'Ouricuri-PE');
  assert.equal(r.catalogo.pedidoMinimoCentavos, 1500);
  assert.equal(r.catalogo.categorias[0].descricao, 'Forno a lenha');
});

test('validação clara: foto inválida, grupo min>max, duplicados, preço zero', () => {
  const casos = [
    { itens: [{ nome: 'Xis', preco: 10, imagem: 'javascript:alert(1)' }] },
    { itens: [{ nome: 'Xis', preco: 10, gruposOpcoes: [{ nome: 'G', min: 3, max: 1, opcoes: [{ nome: 'A' }] }] }] },
    { itens: [{ nome: 'Xis', preco: 10 }, { nome: 'Xis', preco: 12 }] },
    { itens: [{ nome: 'Xis', preco: 0 }] },
    { itens: [{ nome: 'Xis', tamanhos: [{ nome: 'G', preco: 10 }, { nome: 'G', preco: 12 }] }] },
    { itens: [{ nome: 'Xis', preco: 10, gruposOpcoes: [{ nome: 'G', min: 1, opcoes: [{ nome: 'A', disponivel: false }] }] }] },
  ];
  for (const c of casos) {
    const r = normalizarCatalogo(perfil, c);
    assert.equal(r.ok, false, JSON.stringify(c));
    assert.ok(r.erros.length && r.aviso.length > 5);
  }
});

test('importação em lote CSV e JSON', () => {
  const csv = importarLote({ conteudo: 'nome;categoria;preco;destaque\nPizza Mussarela;Pizzas;49,90;sim\nSuco;Bebidas;9,50;' });
  assert.equal(csv.ok, true); assert.equal(csv.itens.length, 2);
  assert.equal(csv.itens[0].destaque, true);
  const json = importarLote({ conteudo: '[{"nome":"Brownie","preco":9}]' });
  assert.equal(json.ok, true);
  assert.equal(importarLote({ conteudo: 'nome;categoria\nX;Pizzas' }).ok, false);
});

test('Wilson migrada sem perder preços reais; edição do restaurante persiste', async () => {
  const tenants = criarTenants({ persistencia: criarPersistenciaMemoria(), catalogo: catalogoExemplo, env: {} });
  const cad = await tenants.cadastrar({ nome: 'Wilson Pizzas Forno a Lenha', tenantId: 'wilson-pizza' });
  assert.equal(cad.ok, true);
  const cat = await tenants.obterCatalogo('wilson-pizza');
  assert.equal(cat.itens.length, 39);
  assert.equal(cat.pedidoMinimoCentavos, 1500);
  const monte = cat.itens.find((i) => i.id === 'monte-sua-pizza');
  assert.equal(monte.destaque, true);
  const sabores = monte.gruposOpcoes.find((g) => g.id === 'sabores');
  assert.equal(sabores.opcoes.find((o) => o.id === 'calabresa').precosPorTamanho.grande, 5300);
  assert.equal(cat.itens.filter((i) => i.imagem).length, 38);
  // Editar um preço não é mais ignorado pela versão fixa.
  const espaguete = cat.itens.find((i) => i.nome === 'Espaguete');
  const r = await tenants.adicionarItem('wilson-pizza', { ...espaguete, tamanhos: [{ nome: 'Unidade', precoCentavos: 2700 }] });
  assert.equal(r.ok, true, JSON.stringify(r.erros));
  const depois = await tenants.obterCatalogo('wilson-pizza');
  assert.equal(depois.itens.find((i) => i.id === espaguete.id).tamanhos[0].precoCentavos, 2700);
  assert.equal(depois.itens.length, 39);
});

test('página pública: busca, destaque, esgotado, adicionais e sem texto genérico', () => {
  const cat = structuredClone(catalogoWilson);
  cat.itens[0].disponivel = false;
  const html = paginaCardapio({ nome: cat.nome, tenantId: 'wilson-pizza' }, cat);
  assert.match(html, /Buscar no cardápio/);
  assert.match(html, /Destaque da casa/);
  assert.match(html, /Esgotado/);
  assert.match(html, /toggleAdicional/);
  assert.doesNotMatch(html, /Toque em um item para montar/);
});

test('HTTP: importar em lote e editar produto com token do restaurante', async (t) => {
  const { server } = criarServidor({ env: { API_KEY: 'plat', NODE_ENV: 'test' },
    persistencia: criarPersistenciaMemoria() });
  await new Promise((r) => server.listen(0, r)); t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = async (path, body, headers = {}) => {
    const r = await fetch(base + path, { method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
    return { status: r.status, corpo: await r.json() };
  };
  const cad = await post('/api/restaurantes', { nome: 'Lanchonete Sol' }, { 'x-api-key': 'plat' });
  const tk = { 'x-tenant-token': cad.corpo.token };
  const imp = await post(`/api/tenant/${cad.corpo.tenantId}/catalogo/importar`,
    { conteudo: 'nome;categoria;preco\nX-Burger;Lanches;25,00\nSuco;Bebidas;8,00' }, tk);
  assert.equal(imp.status, 200, JSON.stringify(imp.corpo));
  assert.equal(imp.corpo.importados, 2);
  const put = await fetch(`${base}/api/tenant/${cad.corpo.tenantId}/catalogo/itens/x-burger`,
    { method: 'PUT', headers: { 'Content-Type': 'application/json', ...tk },
      body: JSON.stringify({ nome: 'X-Burger', categoria: 'Lanches', preco: 27, destaque: true }) });
  const corpo = await put.json();
  assert.equal(put.status, 200, JSON.stringify(corpo));
  assert.equal(corpo.catalogo.itens.find((i) => i.id === 'x-burger').tamanhos[0].precoCentavos, 2700);
  const invalido = await post(`/api/tenant/${cad.corpo.tenantId}/catalogo/itens`,
    { nome: 'Quebrado', preco: 'abc' }, tk);
  assert.equal(invalido.status, 422);
  assert.match(invalido.corpo.aviso, /preço válido/i);
});
