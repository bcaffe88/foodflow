'use strict';
// Cardápio Wilson Pizzas Forno a Lenha — preços, nomes, descrições e fotos reais extraídos do iFood (Ouricuri-PE).
// Grupos de opções no modelo do cardápio próprio da Wilson (tamanhos, sabores fracionados, massa, borda).
module.exports = { catalogoWilson: {
 "tenantId": "wilson-pizza",
 "nome": "Wilson Pizzas Forno a Lenha",
 "cidade": "Ouricuri-PE",
 "avaliacao": 4.8,
 "pedidoMinimoCentavos": 1500,
 "abreTexto": "Abre às 18h",
 "horario": {
  "abre": 18,
  "fecha": 23
 },
 "categorias": [
  {
   "id": "massas-tradicionais",
   "nome": "Massas Tradicionais",
   "ordem": 0
  },
  {
   "id": "pizzas",
   "nome": "Pizzas",
   "ordem": 1
  },
  {
   "id": "lasanhas",
   "nome": "Lasanhas",
   "ordem": 2
  },
  {
   "id": "petiscos",
   "nome": "Petiscos",
   "ordem": 3
  },
  {
   "id": "refrigerantes",
   "nome": "Refrigerantes",
   "ordem": 4
  },
  {
   "id": "outros",
   "nome": "Outros",
   "ordem": 5
  },
  {
   "id": "sucos",
   "nome": "Sucos",
   "ordem": 6
  }
 ],
 "itens": [
  {
   "id": "massas-tradicionais-espaguete",
   "categoriaId": "massas-tradicionais",
   "nome": "Espaguete",
   "descricao": "Serve 1 pessoa",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 2600
    }
   ],
   "adicionais": [],
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/f226a2e0-0920-4ec3-82e3-359818f5745c/202112011902_30B1_i.jpg",
   "ordem": 0,
   "serve": "1 pessoa"
  },
  {
   "id": "massas-tradicionais-parafuso",
   "categoriaId": "massas-tradicionais",
   "nome": "Parafuso",
   "descricao": "Serve 1 pessoa",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 2600
    }
   ],
   "adicionais": [],
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/f226a2e0-0920-4ec3-82e3-359818f5745c/202112011903_1VTF_i.jpg",
   "ordem": 1,
   "serve": "1 pessoa"
  },
  {
   "id": "massas-tradicionais-penne",
   "categoriaId": "massas-tradicionais",
   "nome": "Penne",
   "descricao": "Serve 1 pessoa",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 2600
    }
   ],
   "adicionais": [],
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/f226a2e0-0920-4ec3-82e3-359818f5745c/202112011905_1OWI_i.jpg",
   "ordem": 2,
   "serve": "1 pessoa"
  },
  {
   "id": "massas-tradicionais-talharim",
   "categoriaId": "massas-tradicionais",
   "nome": "Talharim",
   "descricao": "Serve 1 pessoa",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 2600
    }
   ],
   "adicionais": [],
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/f226a2e0-0920-4ec3-82e3-359818f5745c/202112011904_7SE1_i.jpg",
   "ordem": 3,
   "serve": "1 pessoa"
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
   ],
   "ordem": 4,
   "destaque": true
  },
  {
   "id": "lasanhas-presunto-e-queijo",
   "categoriaId": "lasanhas",
   "nome": "Lasanha presunto e queijo",
   "descricao": "Massa caseira e serve uma pessoa",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 3500
    }
   ],
   "adicionais": [],
   "ordem": 5,
   "serve": "1 pessoa",
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/6a70a788-dc77-4f51-b76d-d5e72962ba9c/202307060137_I4F3_i.jpg"
  },
  {
   "id": "lasanhas-quatro-queijos",
   "categoriaId": "lasanhas",
   "nome": "Lasanha Quatro Queijos",
   "descricao": "Massa caseira e serve uma pessoa",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 3500
    }
   ],
   "adicionais": [],
   "ordem": 6,
   "serve": "1 pessoa",
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/6a70a788-dc77-4f51-b76d-d5e72962ba9c/202307060138_OC5Q_i.jpg"
  },
  {
   "id": "lasanhas-frango-molho-branco",
   "categoriaId": "lasanhas",
   "nome": "Lasanha de frango com molho branco",
   "descricao": "Massa caseira e serve uma pessoa",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 3500
    }
   ],
   "adicionais": [],
   "ordem": 7,
   "serve": "1 pessoa",
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/6a70a788-dc77-4f51-b76d-d5e72962ba9c/202307060139_61DH_i.jpg"
  },
  {
   "id": "lasanhas-carne-de-sol",
   "categoriaId": "lasanhas",
   "nome": "Lasanha de carne de sol",
   "descricao": "Massa caseira e serve uma pessoa",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 3500
    }
   ],
   "adicionais": [],
   "ordem": 8,
   "serve": "1 pessoa",
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/6a70a788-dc77-4f51-b76d-d5e72962ba9c/202307060139_175R_i.jpg"
  },
  {
   "id": "petiscos-arroz",
   "categoriaId": "petiscos",
   "nome": "Arroz",
   "descricao": "Serve 1 pessoa",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 700
    }
   ],
   "adicionais": [],
   "ordem": 9,
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/6a70a788-dc77-4f51-b76d-d5e72962ba9c/202403191541_M1NH_i.jpg"
  },
  {
   "id": "petiscos-frango-a-passarinho",
   "categoriaId": "petiscos",
   "nome": "Frango a passarinho",
   "descricao": "Acompanha fritas e salada",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 3500
    }
   ],
   "adicionais": [],
   "ordem": 10,
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/6a70a788-dc77-4f51-b76d-d5e72962ba9c/202403191542_4250_i.jpg"
  },
  {
   "id": "petiscos-batata-frita-bacon-cheddar",
   "categoriaId": "petiscos",
   "nome": "Batata frita com bacon e cheddar",
   "descricao": "",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 3000
    }
   ],
   "adicionais": [],
   "ordem": 11,
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/6a70a788-dc77-4f51-b76d-d5e72962ba9c/202403191544_GPE8_i.jpg"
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
   "adicionais": [],
   "ordem": 12,
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/6a70a788-dc77-4f51-b76d-d5e72962ba9c/202403191547_5GBQ_i.jpg"
  },
  {
   "id": "petiscos-camarao-alho-e-oleo-400g",
   "categoriaId": "petiscos",
   "nome": "Camarão alho e óleo 400g",
   "descricao": "Serve 2 pessoas",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 4700
    }
   ],
   "adicionais": [],
   "ordem": 13,
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/6a70a788-dc77-4f51-b76d-d5e72962ba9c/202403191549_016O_i.jpg"
  },
  {
   "id": "refrigerantes-coca-2l",
   "categoriaId": "refrigerantes",
   "nome": "Coca-Cola Garrafa 2l",
   "descricao": "Garrafa 2l",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 1500
    }
   ],
   "adicionais": [],
   "ordem": 14,
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/820af392-002c-47b1-bfae-d7ef31743c7f/202210180102_xnjrg2dofu.jpg"
  },
  {
   "id": "refrigerantes-coca-1l",
   "categoriaId": "refrigerantes",
   "nome": "Coca-Cola Original 1l",
   "descricao": "Garrafa 1l",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 1000
    }
   ],
   "adicionais": [],
   "ordem": 15,
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/820af392-002c-47b1-bfae-d7ef31743c7f/202210190408_8xjeqvl4rbb.jpg"
  },
  {
   "id": "refrigerantes-fanta-laranja-1l",
   "categoriaId": "refrigerantes",
   "nome": "Fanta Laranja 1l",
   "descricao": "Garrafa 1l",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 1000
    }
   ],
   "adicionais": [],
   "ordem": 16,
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/820af392-002c-47b1-bfae-d7ef31743c7f/202210190102_1ckfd013xee.jpg"
  },
  {
   "id": "refrigerantes-caju-sao-geraldo-2l",
   "categoriaId": "refrigerantes",
   "nome": "Refrigerante de Caju São Geraldo Garrafa 2l",
   "descricao": "Garrafa 2l",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 1500
    }
   ],
   "adicionais": [],
   "ordem": 17,
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/820af392-002c-47b1-bfae-d7ef31743c7f/202210180149_kt6haujy0oq.jpg"
  },
  {
   "id": "refrigerantes-guarana-antarctica-2l",
   "categoriaId": "refrigerantes",
   "nome": "Refrigerante Guaraná Antarctica Garrafa 2l",
   "descricao": "Garrafa 2l",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 1500
    }
   ],
   "adicionais": [],
   "ordem": 18,
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/820af392-002c-47b1-bfae-d7ef31743c7f/202302231223_idp358i5q6.jpg"
  },
  {
   "id": "refrigerantes-guarana-1l",
   "categoriaId": "refrigerantes",
   "nome": "Refrigerante Guaraná Antarctica 1l",
   "descricao": "Garrafa 1l",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 1000
    }
   ],
   "adicionais": [],
   "ordem": 19,
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/820af392-002c-47b1-bfae-d7ef31743c7f/202210202157_idv4s7wc1v.jpg"
  },
  {
   "id": "refrigerantes-fanta-2l",
   "categoriaId": "refrigerantes",
   "nome": "Refrigerante Laranja Fanta Garrafa 2l",
   "descricao": "Garrafa 2l",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 1500
    }
   ],
   "adicionais": [],
   "ordem": 20,
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/820af392-002c-47b1-bfae-d7ef31743c7f/202603261135_7ezfk4mp23u.png"
  },
  {
   "id": "refrigerantes-soda-limonada-2l",
   "categoriaId": "refrigerantes",
   "nome": "Soda Limonada Antarctica 2l",
   "descricao": "Garrafa 2l",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 1500
    }
   ],
   "adicionais": [],
   "ordem": 21,
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/820af392-002c-47b1-bfae-d7ef31743c7f/202510031741_yawfhuosdcc.jpeg"
  },
  {
   "id": "outros-agua-indaia-500ml",
   "categoriaId": "outros",
   "nome": "Água Mineral Indaiá 500ml",
   "descricao": "Garrafa 500ml",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 400
    }
   ],
   "adicionais": [],
   "ordem": 22,
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/820af392-002c-47b1-bfae-d7ef31743c7f/202210200058_08wkkhoox6nj.jpg"
  },
  {
   "id": "outros-heineken-long-neck",
   "categoriaId": "outros",
   "nome": "Heineken Long Neck 330ml",
   "descricao": "Produto para maiores de 18 anos",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 1200
    }
   ],
   "adicionais": [],
   "ordem": 23,
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/820af392-002c-47b1-bfae-d7ef31743c7f/202210192302_h5hcy03zon6.jpg"
  },
  {
   "id": "outros-h2o-limoneto",
   "categoriaId": "outros",
   "nome": "Refrigerante H2O Limoneto Pet 500ml",
   "descricao": "Garrafa 500ml",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 600
    }
   ],
   "adicionais": [],
   "ordem": 24,
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/820af392-002c-47b1-bfae-d7ef31743c7f/202210192314_4txx6jh01yc.jpg"
  },
  {
   "id": "outros-agua-com-gas",
   "categoriaId": "outros",
   "nome": "Água Mineral com Gás Indaiá 500ml",
   "descricao": "Garrafa 500ml",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 500
    }
   ],
   "adicionais": [],
   "ordem": 25,
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/820af392-002c-47b1-bfae-d7ef31743c7f/202210200426_hfmuravdbuk.jpg"
  },
  {
   "id": "outros-aquarius-limao",
   "categoriaId": "outros",
   "nome": "Aquarius Fresh Limão 510ml",
   "descricao": "Garrafa 510ml",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 600
    }
   ],
   "adicionais": [],
   "ordem": 26,
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/820af392-002c-47b1-bfae-d7ef31743c7f/202210192214_aieah0oybyg.jpg"
  },
  {
   "id": "outros-vinho-pergola-1l",
   "categoriaId": "outros",
   "nome": "Vinho Tinto Suave Pérgola 1l",
   "descricao": "Produto para maiores de 18 anos",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 3500
    }
   ],
   "adicionais": [],
   "ordem": 27,
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/820af392-002c-47b1-bfae-d7ef31743c7f/202309181138_8py4o1qdvdp.jpg"
  },
  {
   "id": "outros-vinho-quinta-do-morgado",
   "categoriaId": "outros",
   "nome": "Vinho Tinto Quinta do Morgado Suave 750ml",
   "descricao": "Produto para maiores de 18 anos",
   "disponivel": true,
   "tamanhos": [
    {
     "id": "unico",
     "nome": "Unidade",
     "precoCentavos": 2500
    }
   ],
   "adicionais": [],
   "ordem": 28,
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/820af392-002c-47b1-bfae-d7ef31743c7f/202210181021_5s1w9hskh8k.jpg"
  },
  {
   "id": "sucos-abacaxi",
   "categoriaId": "sucos",
   "nome": "Suco Abacaxi",
   "descricao": "Copo 500ml",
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
   ],
   "ordem": 29,
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/f226a2e0-0920-4ec3-82e3-359818f5745c/202112021855_6A3K_i.jpg"
  },
  {
   "id": "sucos-abacaxi-c-hortela",
   "categoriaId": "sucos",
   "nome": "Suco Abacaxi c/ hortelã",
   "descricao": "Copo 500ml",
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
   ],
   "ordem": 30,
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/f226a2e0-0920-4ec3-82e3-359818f5745c/202112021855_6A3K_i.jpg"
  },
  {
   "id": "sucos-acerola",
   "categoriaId": "sucos",
   "nome": "Suco Acerola",
   "descricao": "Copo 500ml",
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
   ],
   "ordem": 31,
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/f226a2e0-0920-4ec3-82e3-359818f5745c/202112021855_6A3K_i.jpg"
  },
  {
   "id": "sucos-caja",
   "categoriaId": "sucos",
   "nome": "Suco Cajá",
   "descricao": "Copo 500ml",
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
   ],
   "ordem": 32,
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/f226a2e0-0920-4ec3-82e3-359818f5745c/202112021855_6A3K_i.jpg"
  },
  {
   "id": "sucos-caju",
   "categoriaId": "sucos",
   "nome": "Suco Caju",
   "descricao": "Copo 500ml",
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
   ],
   "ordem": 33,
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/f226a2e0-0920-4ec3-82e3-359818f5745c/202112021855_6A3K_i.jpg"
  },
  {
   "id": "sucos-goiaba",
   "categoriaId": "sucos",
   "nome": "Suco Goiaba",
   "descricao": "Copo 500ml",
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
   ],
   "ordem": 34,
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/f226a2e0-0920-4ec3-82e3-359818f5745c/202112021855_6A3K_i.jpg"
  },
  {
   "id": "sucos-graviola",
   "categoriaId": "sucos",
   "nome": "Suco Graviola",
   "descricao": "Copo 500ml",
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
   ],
   "ordem": 35,
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/f226a2e0-0920-4ec3-82e3-359818f5745c/202112021855_6A3K_i.jpg"
  },
  {
   "id": "sucos-morango",
   "categoriaId": "sucos",
   "nome": "Suco Morango",
   "descricao": "Copo 500ml",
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
   ],
   "ordem": 36,
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/f226a2e0-0920-4ec3-82e3-359818f5745c/202112021855_6A3K_i.jpg"
  },
  {
   "id": "sucos-maracuja",
   "categoriaId": "sucos",
   "nome": "Suco Maracujá",
   "descricao": "Copo 500ml",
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
   ],
   "ordem": 37,
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/f226a2e0-0920-4ec3-82e3-359818f5745c/202112021855_6A3K_i.jpg"
  },
  {
   "id": "sucos-laranja",
   "categoriaId": "sucos",
   "nome": "Suco Laranja",
   "descricao": "Copo 500ml",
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
   ],
   "ordem": 38,
   "imagem": "https://static.ifood-static.com.br/image/upload/t_low/pratos/f226a2e0-0920-4ec3-82e3-359818f5745c/202112021855_6A3K_i.jpg"
  }
 ],
 "taxasEntrega": {
  "centro": 0
 }
} };
