'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarServidor } = require('../src/server');

test('raiz abre a página inicial pública, sem senha de teste nem dado inventado', async (t) => {
  const { server } = criarServidor({ env: { NODE_ENV: 'test', API_KEY: 'chave-teste' } });
  await new Promise((r) => server.listen(0, r));
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  const r = await fetch(`${base}/`);
  const html = await r.text();
  assert.equal(r.status, 200);
  assert.match(html, /Food<span>Flow<\/span>/);
  assert.match(html, /href="\/cardapio\/wilson-pizza"/);
  assert.match(html, /R\$ 297\/mês/);
  assert.match(html, /WhatsApp por QR Code/);
  assert.doesNotMatch(html, /senha|token|sk_live|sk_test/i);
});
