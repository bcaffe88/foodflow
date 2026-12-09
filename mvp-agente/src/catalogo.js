'use strict';
// Catálogo de exemplo genérico (pizzaria fictícia). Preços SEMPRE em centavos.
// Em produção isto vem do banco do núcleo FoodFlow, por tenant.
const catalogoExemplo = {
  tenantId: 'pizzaria-exemplo',
  nome: 'Pizzaria Exemplo',
  horario: { abre: 18, fecha: 23 }, // hora local, [abre, fecha)
  categorias: [
    { id: 'pizzas', nome: 'Pizzas' },
    { id: 'bebidas', nome: 'Bebidas' },
    { id: 'sobremesas', nome: 'Sobremesas' },
  ],
  itens: [
    {
      id: 'pizza-mussarela', categoriaId: 'pizzas', nome: 'Pizza Mussarela',
      descricao: 'Molho de tomate, mussarela e orégano', disponivel: true,
      tamanhos: [
        { id: 'broto', nome: 'Broto (4 fatias)', precoCentavos: 2990 },
        { id: 'grande', nome: 'Grande (8 fatias)', precoCentavos: 4990 },
      ],
      adicionais: [
        { id: 'borda-catupiry', nome: 'Borda de catupiry', precoCentavos: 800 },
        { id: 'extra-mussarela', nome: 'Extra mussarela', precoCentavos: 600 },
        { id: 'bacon', nome: 'Bacon', precoCentavos: 700 },
      ],
    },
    {
      id: 'pizza-calabresa', categoriaId: 'pizzas', nome: 'Pizza Calabresa',
      descricao: 'Calabresa, cebola e mussarela', disponivel: true,
      tamanhos: [
        { id: 'broto', nome: 'Broto (4 fatias)', precoCentavos: 3290 },
        { id: 'grande', nome: 'Grande (8 fatias)', precoCentavos: 5490 },
      ],
      adicionais: [
        { id: 'borda-catupiry', nome: 'Borda de catupiry', precoCentavos: 800 },
        { id: 'extra-calabresa', nome: 'Extra calabresa', precoCentavos: 700 },
      ],
    },
    {
      id: 'pizza-portuguesa', categoriaId: 'pizzas', nome: 'Pizza Portuguesa',
      descricao: 'Presunto, ovo, cebola, ervilha e mussarela', disponivel: false,
      tamanhos: [{ id: 'grande', nome: 'Grande (8 fatias)', precoCentavos: 5990 }],
      adicionais: [],
    },
    {
      id: 'refri-2l', categoriaId: 'bebidas', nome: 'Refrigerante 2L',
      descricao: 'Garrafa 2 litros', disponivel: true,
      tamanhos: [{ id: 'unico', nome: '2L', precoCentavos: 1200 }],
      adicionais: [],
    },
    {
      id: 'suco-laranja', categoriaId: 'bebidas', nome: 'Suco de laranja 500ml',
      descricao: 'Natural', disponivel: true,
      tamanhos: [{ id: 'unico', nome: '500ml', precoCentavos: 1000 }],
      adicionais: [],
    },
    {
      id: 'brownie', categoriaId: 'sobremesas', nome: 'Brownie',
      descricao: 'Chocolate meio amargo', disponivel: true,
      tamanhos: [{ id: 'unico', nome: 'Unidade', precoCentavos: 900 }],
      adicionais: [{ id: 'sorvete', nome: 'Bola de sorvete', precoCentavos: 500 }],
    },
  ],
  // Taxa de entrega por bairro (centavos). Bairro fora da lista = não atendido.
  taxasEntrega: {
    'centro': 500,
    'vila nova': 700,
    'jardim america': 900,
  },
};
module.exports = { catalogoExemplo };
