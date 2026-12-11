'use strict';
// Cardápio Wilson (preços iFood importados) com grupos de opções estilo iFood/repo Card-pio-Wilson-.
module.exports={catalogoWilson:{
 "tenantId": "wilson-pizza",
 "nome": "Wilson Pizzas Forno a Lenha",
 "cidade": "Ouricuri-PE", "avaliacao": 4.8, "pedidoMinimoCentavos": 1500, "abreTexto": "Abre às 18h",
 "horario": {
  "abre": 18,
  "fecha": 23
 },
 "categorias": [
  {
   "id": "massas-tradicionais",
   "nome": "Massas Tradicionais"
  },
  {
   "id": "pizzas",
   "nome": "Pizzas"
  },
  {
   "id": "lasanhas",
   "nome": "Lasanhas"
  },
  {
   "id": "petiscos",
   "nome": "Petiscos"
  },
  {
   "id": "refrigerantes",
   "nome": "Refrigerantes"
  },
  {
   "id": "outros",
   "nome": "Outros"
  },
  {
   "id": "sucos",
   "nome": "Sucos"
  }
 ],
 "itens": [
  {
   "id": "massas-tradicionais-espaguete",
   "categoriaId": "massas-tradicionais",
   "nome": "Espaguete",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 2600
    }
   ],
   "adicionais": [],
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/f226a2e0-0920-4ec3-82e3-359818f5745c/202112011902_30B1_i.jpg"
  },
  {
   "id": "massas-tradicionais-parafuso",
   "categoriaId": "massas-tradicionais",
   "nome": "Parafuso",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 2600
    }
   ],
   "adicionais": [],
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/f226a2e0-0920-4ec3-82e3-359818f5745c/202112011903_1VTF_i.jpg"
  },
  {
   "id": "massas-tradicionais-penne",
   "categoriaId": "massas-tradicionais",
   "nome": "Penne",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 2600
    }
   ],
   "adicionais": [],
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/f226a2e0-0920-4ec3-82e3-359818f5745c/202112011905_1OWI_i.jpg"
  },
  {
   "id": "massas-tradicionais-talharim",
   "categoriaId": "massas-tradicionais",
   "nome": "Talharim",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 2600
    }
   ],
   "adicionais": [],
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/f226a2e0-0920-4ec3-82e3-359818f5745c/202112011904_7SE1_i.jpg"
  },
  {
   "id": "monte-sua-pizza",
   "categoriaId": "pizzas",
   "nome": "Monte sua pizza",
   "descricao": "Escolha o tamanho, os sabores (fracionados), a massa e a borda.",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "pequena",
     "nome": "Pequena (4 pedaços)",
     "precoCentavos": 0
    },
    {
     "id": "media",
     "nome": "Média (6 pedaços)",
     "precoCentavos": 0
    },
    {
     "id": "grande",
     "nome": "Grande (8 pedaços)",
     "precoCentavos": 0
    },
    {
     "id": "super",
     "nome": "Super (12 pedaços)",
     "precoCentavos": 0
    }
   ],
   "adicionais": [],
   "gruposOpcoes": [
    {
     "id": "sabores",
     "nome": "Sabores",
     "min": 1,
     "max": 4,
     "maxPorTamanho": {
      "pequena": 2,
      "media": 2,
      "grande": 3,
      "super": 4
     },
     "regra": "fracionado",
     "opcoes": [
      {
       "id": "banana-chocolate",
       "nome": "Banana chocolate",
       "precosPorTamanho": {
        "pequena": 4000,
        "grande": 6200,
        "super": 6400,
        "media": 5100
       }
      },
      {
       "id": "romeu-julieta",
       "nome": "Romeu Julieta",
       "precosPorTamanho": {
        "pequena": 4000,
        "grande": 6200,
        "super": 6400,
        "media": 5100
       }
      },
      {
       "id": "cartola",
       "nome": "Cartola",
       "precosPorTamanho": {
        "pequena": 4000,
        "grande": 6200,
        "super": 6400,
        "media": 5100
       }
      },
      {
       "id": "banana-lc",
       "nome": "Banana LC",
       "precosPorTamanho": {
        "pequena": 4000,
        "grande": 6200,
        "super": 6400,
        "media": 5100
       }
      },
      {
       "id": "atum-c-creme-cheese",
       "nome": "Atum c/ creme cheese",
       "precosPorTamanho": {
        "pequena": 4000,
        "grande": 6800,
        "super": 8500,
        "media": 5400
       }
      },
      {
       "id": "charque",
       "nome": "Charque",
       "precosPorTamanho": {
        "pequena": 3800,
        "media": 5000,
        "grande": 6200,
        "super": 8500
       }
      },
      {
       "id": "frango-c-creme-cheese",
       "nome": "Frango c/ creme cheese",
       "precosPorTamanho": {
        "pequena": 4000,
        "media": 5300,
        "grande": 6800,
        "super": 8500
       }
      },
      {
       "id": "carne-sol-c-creme-cheese",
       "nome": "Carne Sol c/ creme cheese",
       "precosPorTamanho": {
        "pequena": 3800,
        "media": 5300,
        "grande": 6200,
        "super": 8500
       }
      },
      {
       "id": "carne-sol-c-cheddar",
       "nome": "Carne Sol c/ cheddar",
       "precosPorTamanho": {
        "pequena": 4000,
        "media": 5300,
        "grande": 6800,
        "super": 8500
       }
      },
      {
       "id": "frango-c-cheddar",
       "nome": "Frango c/ Cheddar",
       "precosPorTamanho": {
        "pequena": 3800,
        "grande": 6200,
        "super": 8500,
        "media": 5000
       }
      },
      {
       "id": "4-queijos",
       "nome": "4 Queijos",
       "precosPorTamanho": {
        "pequena": 4025,
        "grande": 6325,
        "super": 8050,
        "media": 5175
       }
      },
      {
       "id": "milho-verde",
       "nome": "Milho Verde",
       "precosPorTamanho": {
        "pequena": 3300,
        "media": 4500,
        "grande": 5000,
        "super": 6400
       }
      },
      {
       "id": "veneza",
       "nome": "Veneza",
       "precosPorTamanho": {
        "pequena": 3300,
        "media": 4500,
        "grande": 5300,
        "super": 7300
       }
      },
      {
       "id": "lombinho",
       "nome": "Lombinho",
       "precosPorTamanho": {
        "pequena": 3300,
        "media": 4500,
        "grande": 5300,
        "super": 7300
       }
      },
      {
       "id": "alho",
       "nome": "Alho",
       "precosPorTamanho": {
        "pequena": 4025,
        "grande": 6325,
        "super": 7475,
        "media": 5175
       }
      },
      {
       "id": "sertaneja",
       "nome": "Sertaneja",
       "precosPorTamanho": {
        "pequena": 3300,
        "media": 4500,
        "grande": 5300,
        "super": 7300
       }
      },
      {
       "id": "baiana",
       "nome": "Baiana",
       "precosPorTamanho": {
        "pequena": 4000,
        "grande": 6550,
        "super": 8600,
        "media": 5275
       }
      },
      {
       "id": "a-sua-moda",
       "nome": "A Sua Moda",
       "precosPorTamanho": {
        "pequena": 4025,
        "grande": 6325,
        "super": 9200,
        "media": 5175
       }
      },
      {
       "id": "suica",
       "nome": "Suiça",
       "precosPorTamanho": {
        "pequena": 3500,
        "media": 4700,
        "grande": 5600,
        "super": 7000
       }
      },
      {
       "id": "peperone",
       "nome": "Peperone",
       "precosPorTamanho": {
        "pequena": 3500,
        "media": 4500,
        "grande": 5600,
        "super": 7000
       }
      },
      {
       "id": "espanhola",
       "nome": "Espanhola",
       "precosPorTamanho": {
        "pequena": 3500,
        "media": 4500,
        "grande": 5600,
        "super": 7000
       }
      },
      {
       "id": "a-moda-do-chefe",
       "nome": "À Moda Do Chefe",
       "precosPorTamanho": {
        "pequena": 3800,
        "media": 5000,
        "grande": 6200,
        "super": 8500
       }
      },
      {
       "id": "marguerita",
       "nome": "Marguerita",
       "precosPorTamanho": {
        "pequena": 3300,
        "media": 4500,
        "grande": 5000,
        "super": 6500
       }
      },
      {
       "id": "a-moda-pizzaiolo",
       "nome": "À Moda Pizzaiolo",
       "precosPorTamanho": {
        "pequena": 3800,
        "media": 5000,
        "grande": 6200,
        "super": 8500
       }
      },
      {
       "id": "palmito",
       "nome": "Palmito",
       "precosPorTamanho": {
        "pequena": 3300,
        "media": 4400,
        "grande": 5300,
        "super": 7000
       }
      },
      {
       "id": "bolonhesa-especial",
       "nome": "Bolonhesa Especial",
       "precosPorTamanho": {
        "pequena": 3500,
        "media": 3900,
        "grande": 4700,
        "super": 6000
       }
      },
      {
       "id": "bolonhesa",
       "nome": "Bolonhesa",
       "precosPorTamanho": {
        "pequena": 3300,
        "media": 4500,
        "grande": 5000,
        "super": 6500
       }
      },
      {
       "id": "a-moda-do-forneiro",
       "nome": "A Moda Do Forneiro",
       "precosPorTamanho": {
        "pequena": 4025,
        "grande": 8625,
        "super": 10350,
        "media": 6325
       }
      },
      {
       "id": "toscana",
       "nome": "Toscana",
       "precosPorTamanho": {
        "pequena": 3300,
        "media": 4400,
        "grande": 5300,
        "super": 7000
       }
      },
      {
       "id": "a-grega",
       "nome": "À Grega",
       "precosPorTamanho": {
        "pequena": 3300,
        "media": 4800,
        "grande": 6800,
        "super": 7200
       }
      },
      {
       "id": "vegetariana",
       "nome": "Vegetariana",
       "precosPorTamanho": {
        "pequena": 3500,
        "media": 4700,
        "grande": 5600,
        "super": 7000
       }
      },
      {
       "id": "carne-de-sol",
       "nome": "Carne De Sol",
       "precosPorTamanho": {
        "pequena": 3900,
        "media": 5200,
        "grande": 6900,
        "super": 9000
       }
      },
      {
       "id": "frango-bolonhesa",
       "nome": "Frango Bolonhesa",
       "precosPorTamanho": {
        "pequena": 3800,
        "media": 5000,
        "grande": 6200,
        "super": 8500
       }
      },
      {
       "id": "caipira",
       "nome": "Caipira",
       "precosPorTamanho": {
        "pequena": 3800,
        "media": 5000,
        "grande": 6200,
        "super": 8500
       }
      },
      {
       "id": "nordestina",
       "nome": "Nordestina",
       "precosPorTamanho": {
        "pequena": 3800,
        "media": 5000,
        "grande": 6200,
        "super": 8500
       }
      },
      {
       "id": "atum",
       "nome": "Atum",
       "precosPorTamanho": {
        "pequena": 4000,
        "grande": 6800,
        "super": 8600,
        "media": 5400
       }
      },
      {
       "id": "napolitana",
       "nome": "Napolitana",
       "precosPorTamanho": {
        "pequena": 3300,
        "media": 4500,
        "grande": 4700,
        "super": 6300
       }
      },
      {
       "id": "francesa",
       "nome": "Francesa",
       "precosPorTamanho": {
        "pequena": 3500,
        "media": 4700,
        "grande": 5700,
        "super": 7600
       }
      },
      {
       "id": "a-moda-da-casa",
       "nome": "A Moda Da Casa",
       "precosPorTamanho": {
        "pequena": 4025,
        "grande": 6325,
        "super": 9200,
        "media": 5175
       }
      },
      {
       "id": "bacon",
       "nome": "Bacon",
       "precosPorTamanho": {
        "pequena": 4000,
        "grande": 6800,
        "super": 8600,
        "media": 5400
       }
      },
      {
       "id": "frango-c-catupiry",
       "nome": "Frango c/ Catupiry",
       "precosPorTamanho": {
        "pequena": 3800,
        "media": 5000,
        "grande": 6200,
        "super": 8500
       }
      },
      {
       "id": "frango-c-mussarela",
       "nome": "Frango c/ Mussarela",
       "precosPorTamanho": {
        "pequena": 2800,
        "media": 4000,
        "grande": 4600,
        "super": 6100
       }
      },
      {
       "id": "bauru",
       "nome": "Bauru",
       "precosPorTamanho": {
        "pequena": 3300,
        "media": 4500,
        "grande": 5300,
        "super": 7000
       }
      },
      {
       "id": "portuguesa",
       "nome": "Portuguesa",
       "precosPorTamanho": {
        "pequena": 3500,
        "media": 4700,
        "grande": 5700,
        "super": 7700
       }
      },
      {
       "id": "a-moda-do-wilson",
       "nome": "A Moda Do Wilson",
       "precosPorTamanho": {
        "pequena": 4025,
        "grande": 7400,
        "super": 10100,
        "media": 5712
       }
      },
      {
       "id": "calabresa",
       "nome": "Calabresa",
       "precosPorTamanho": {
        "pequena": 3300,
        "media": 4500,
        "grande": 5300,
        "super": 7000
       }
      },
      {
       "id": "mussarela",
       "nome": "Mussarela",
       "precosPorTamanho": {
        "pequena": 3300,
        "media": 4500,
        "grande": 5000,
        "super": 6400
       }
      }
     ]
    },
    {
     "id": "massa",
     "nome": "Massa",
     "min": 1,
     "max": 1,
     "opcoes": [
      {
       "id": "fina",
       "nome": "Massa fina",
       "precoCentavos": 0
      },
      {
       "id": "media",
       "nome": "Massa média",
       "precoCentavos": 0
      },
      {
       "id": "grossa",
       "nome": "Massa grossa",
       "precoCentavos": 0
      }
     ]
    },
    {
     "id": "borda",
     "nome": "Borda",
     "min": 0,
     "max": 1,
     "opcoes": [
      {
       "id": "tradicional",
       "nome": "Tradicional",
       "precosPorTamanho": {
        "pequena": 0,
        "media": 0,
        "grande": 0,
        "super": 0
       }
      },
      {
       "id": "catupiry",
       "nome": "Catupiry",
       "precosPorTamanho": {
        "pequena": 400,
        "media": 500,
        "grande": 600,
        "super": 800
       }
      },
      {
       "id": "cheddar",
       "nome": "Cheddar",
       "precosPorTamanho": {
        "pequena": 400,
        "media": 500,
        "grande": 600,
        "super": 800
       }
      },
      {
       "id": "mussarela",
       "nome": "Mussarela",
       "precosPorTamanho": {
        "pequena": 500,
        "media": 600,
        "grande": 700,
        "super": 1000
       }
      }
     ]
    }
   ]
  },
  {
   "id": "lasanhas-presunto-e-queijo",
   "categoriaId": "lasanhas",
   "nome": "presunto e queijo",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 3500
    }
   ],
   "adicionais": []
  },
  {
   "id": "lasanhas-quatro-queijos",
   "categoriaId": "lasanhas",
   "nome": "Quatro Queijos",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 3500
    }
   ],
   "adicionais": []
  },
  {
   "id": "lasanhas-frango-molho-branco",
   "categoriaId": "lasanhas",
   "nome": "frango molho branco",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 3500
    }
   ],
   "adicionais": []
  },
  {
   "id": "lasanhas-carne-de-sol",
   "categoriaId": "lasanhas",
   "nome": "carne de sol",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 3500
    }
   ],
   "adicionais": []
  },
  {
   "id": "petiscos-arroz",
   "categoriaId": "petiscos",
   "nome": "Arroz",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 700
    }
   ],
   "adicionais": []
  },
  {
   "id": "petiscos-frango-a-passarinho",
   "categoriaId": "petiscos",
   "nome": "Frango a passarinho",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 3500
    }
   ],
   "adicionais": []
  },
  {
   "id": "petiscos-batata-frita-bacon-cheddar",
   "categoriaId": "petiscos",
   "nome": "Batata frita bacon cheddar",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 3000
    }
   ],
   "adicionais": []
  },
  {
   "id": "petiscos-batata-frita",
   "categoriaId": "petiscos",
   "nome": "Batata Frita",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 1800
    }
   ],
   "adicionais": []
  },
  {
   "id": "petiscos-camarao-alho-e-oleo-400g",
   "categoriaId": "petiscos",
   "nome": "Camarão alho e óleo 400g",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 4700
    }
   ],
   "adicionais": []
  },
  {
   "id": "refrigerantes-coca-2l",
   "categoriaId": "refrigerantes",
   "nome": "Coca 2l",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 1500
    }
   ],
   "adicionais": []
  },
  {
   "id": "refrigerantes-coca-1l",
   "categoriaId": "refrigerantes",
   "nome": "Coca 1l",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 1000
    }
   ],
   "adicionais": []
  },
  {
   "id": "refrigerantes-fanta-laranja-1l",
   "categoriaId": "refrigerantes",
   "nome": "Fanta Laranja 1l",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 1000
    }
   ],
   "adicionais": []
  },
  {
   "id": "refrigerantes-caju-sao-geraldo-2l",
   "categoriaId": "refrigerantes",
   "nome": "Caju São Geraldo 2l",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 1500
    }
   ],
   "adicionais": []
  },
  {
   "id": "refrigerantes-guarana-antarctica-2l",
   "categoriaId": "refrigerantes",
   "nome": "Guaraná Antarctica 2l",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 1500
    }
   ],
   "adicionais": []
  },
  {
   "id": "refrigerantes-guarana-1l",
   "categoriaId": "refrigerantes",
   "nome": "Guaraná 1l",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 1000
    }
   ],
   "adicionais": []
  },
  {
   "id": "refrigerantes-fanta-2l",
   "categoriaId": "refrigerantes",
   "nome": "Fanta 2l",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 1500
    }
   ],
   "adicionais": []
  },
  {
   "id": "refrigerantes-soda-limonada-2l",
   "categoriaId": "refrigerantes",
   "nome": "Soda Limonada 2l",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 1500
    }
   ],
   "adicionais": []
  },
  {
   "id": "outros-agua-indaia-500ml",
   "categoriaId": "outros",
   "nome": "Água Indaiá 500ml",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 400
    }
   ],
   "adicionais": []
  },
  {
   "id": "outros-heineken-long-neck",
   "categoriaId": "outros",
   "nome": "Heineken Long Neck",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 1200
    }
   ],
   "adicionais": []
  },
  {
   "id": "outros-h2o-limoneto",
   "categoriaId": "outros",
   "nome": "H2O Limoneto",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 600
    }
   ],
   "adicionais": []
  },
  {
   "id": "outros-agua-com-gas",
   "categoriaId": "outros",
   "nome": "Água com gás",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 500
    }
   ],
   "adicionais": []
  },
  {
   "id": "outros-aquarius-limao",
   "categoriaId": "outros",
   "nome": "Aquarius Limão",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 600
    }
   ],
   "adicionais": []
  },
  {
   "id": "outros-vinho-pergola-1l",
   "categoriaId": "outros",
   "nome": "Vinho Pérgola 1l",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 3500
    }
   ],
   "adicionais": []
  },
  {
   "id": "outros-vinho-quinta-do-morgado",
   "categoriaId": "outros",
   "nome": "Vinho Quinta do Morgado",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 2500
    }
   ],
   "adicionais": []
  },
  {
   "id": "sucos-abacaxi",
   "categoriaId": "sucos",
   "nome": "Abacaxi",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "500ml",
     "precoCentavos": 800
    }
   ],
   "adicionais": [],
   "gruposOpcoes": [
    {
     "id": "leite",
     "nome": "Preparo",
     "min": 1,
     "max": 1,
     "opcoes": [
      {
       "id": "sem-leite",
       "nome": "Sem leite (água)",
       "precoCentavos": 0
      },
      {
       "id": "com-leite",
       "nome": "Com leite",
       "precoCentavos": 100
      }
     ]
    }
   ]
  },
  {
   "id": "sucos-abacaxi-c-hortela",
   "categoriaId": "sucos",
   "nome": "Abacaxi c/ hortelã",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "500ml",
     "precoCentavos": 800
    }
   ],
   "adicionais": [],
   "gruposOpcoes": [
    {
     "id": "leite",
     "nome": "Preparo",
     "min": 1,
     "max": 1,
     "opcoes": [
      {
       "id": "sem-leite",
       "nome": "Sem leite (água)",
       "precoCentavos": 0
      },
      {
       "id": "com-leite",
       "nome": "Com leite",
       "precoCentavos": 100
      }
     ]
    }
   ]
  },
  {
   "id": "sucos-acerola",
   "categoriaId": "sucos",
   "nome": "Acerola",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "500ml",
     "precoCentavos": 800
    }
   ],
   "adicionais": [],
   "gruposOpcoes": [
    {
     "id": "leite",
     "nome": "Preparo",
     "min": 1,
     "max": 1,
     "opcoes": [
      {
       "id": "sem-leite",
       "nome": "Sem leite (água)",
       "precoCentavos": 0
      },
      {
       "id": "com-leite",
       "nome": "Com leite",
       "precoCentavos": 100
      }
     ]
    }
   ]
  },
  {
   "id": "sucos-caja",
   "categoriaId": "sucos",
   "nome": "Cajá",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "500ml",
     "precoCentavos": 800
    }
   ],
   "adicionais": [],
   "gruposOpcoes": [
    {
     "id": "leite",
     "nome": "Preparo",
     "min": 1,
     "max": 1,
     "opcoes": [
      {
       "id": "sem-leite",
       "nome": "Sem leite (água)",
       "precoCentavos": 0
      },
      {
       "id": "com-leite",
       "nome": "Com leite",
       "precoCentavos": 100
      }
     ]
    }
   ]
  },
  {
   "id": "sucos-caju",
   "categoriaId": "sucos",
   "nome": "Caju",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "500ml",
     "precoCentavos": 800
    }
   ],
   "adicionais": [],
   "gruposOpcoes": [
    {
     "id": "leite",
     "nome": "Preparo",
     "min": 1,
     "max": 1,
     "opcoes": [
      {
       "id": "sem-leite",
       "nome": "Sem leite (água)",
       "precoCentavos": 0
      },
      {
       "id": "com-leite",
       "nome": "Com leite",
       "precoCentavos": 100
      }
     ]
    }
   ]
  },
  {
   "id": "sucos-goiaba",
   "categoriaId": "sucos",
   "nome": "Goiaba",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "500ml",
     "precoCentavos": 800
    }
   ],
   "adicionais": [],
   "gruposOpcoes": [
    {
     "id": "leite",
     "nome": "Preparo",
     "min": 1,
     "max": 1,
     "opcoes": [
      {
       "id": "sem-leite",
       "nome": "Sem leite (água)",
       "precoCentavos": 0
      },
      {
       "id": "com-leite",
       "nome": "Com leite",
       "precoCentavos": 100
      }
     ]
    }
   ]
  },
  {
   "id": "sucos-graviola",
   "categoriaId": "sucos",
   "nome": "Graviola",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "500ml",
     "precoCentavos": 800
    }
   ],
   "adicionais": [],
   "gruposOpcoes": [
    {
     "id": "leite",
     "nome": "Preparo",
     "min": 1,
     "max": 1,
     "opcoes": [
      {
       "id": "sem-leite",
       "nome": "Sem leite (água)",
       "precoCentavos": 0
      },
      {
       "id": "com-leite",
       "nome": "Com leite",
       "precoCentavos": 100
      }
     ]
    }
   ]
  },
  {
   "id": "sucos-morango",
   "categoriaId": "sucos",
   "nome": "Morango",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "500ml",
     "precoCentavos": 800
    }
   ],
   "adicionais": [],
   "gruposOpcoes": [
    {
     "id": "leite",
     "nome": "Preparo",
     "min": 1,
     "max": 1,
     "opcoes": [
      {
       "id": "sem-leite",
       "nome": "Sem leite (água)",
       "precoCentavos": 0
      },
      {
       "id": "com-leite",
       "nome": "Com leite",
       "precoCentavos": 100
      }
     ]
    }
   ]
  },
  {
   "id": "sucos-maracuja",
   "categoriaId": "sucos",
   "nome": "Maracujá",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "500ml",
     "precoCentavos": 800
    }
   ],
   "adicionais": [],
   "gruposOpcoes": [
    {
     "id": "leite",
     "nome": "Preparo",
     "min": 1,
     "max": 1,
     "opcoes": [
      {
       "id": "sem-leite",
       "nome": "Sem leite (água)",
       "precoCentavos": 0
      },
      {
       "id": "com-leite",
       "nome": "Com leite",
       "precoCentavos": 100
      }
     ]
    }
   ]
  },
  {
   "id": "sucos-laranja",
   "categoriaId": "sucos",
   "nome": "Laranja",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "500ml",
     "precoCentavos": 1500
    }
   ],
   "adicionais": [],
   "gruposOpcoes": [
    {
     "id": "leite",
     "nome": "Preparo",
     "min": 1,
     "max": 1,
     "opcoes": [
      {
       "id": "sem-leite",
       "nome": "Sem leite (água)",
       "precoCentavos": 0
      },
      {
       "id": "com-leite",
       "nome": "Com leite",
       "precoCentavos": 100
      }
     ]
    }
   ]
  }
 ],
 "taxasEntrega": {
  "centro": 0
 }
}};
