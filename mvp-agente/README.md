# FoodFlow MVP — núcleo do agente (protótipo local)

Protótipo testável do agente que atende, vende pelo cardápio e monta o pedido
no WhatsApp, seguindo a arquitetura do relatório noturno FoodFlow + Sofia.
Node.js puro, **sem dependências externas**, sem rede, sem produção.

## Como rodar

```bash
npm test     # 10 testes automatizados (node --test)
node demo.js # simulação de um pedido completo no terminal
```

## O que tem

- `src/catalogo.js` — catálogo de exemplo (pizzaria fictícia): categorias,
  itens, tamanhos, adicionais, disponibilidade, taxa de entrega por bairro.
  Preços em **centavos**.
- `src/agente.js` — ferramentas do agente como funções puras:
  `listar_categoria`, `buscar_item`, `adicionar_ao_carrinho`, `remover_item`,
  `resumo_pedido`, `calcular_entrega`, `fechar_pedido` (confirmação explícita
  obrigatória), `gerar_pix`, `consultar_status`, `chamar_humano`.
  Carrinho por conversa (tenant + telefone). Máquina de estados do pedido com
  transições validadas. Proteções da Sofia: anti-flood, horário de
  funcionamento, handoff humano. Parser de webhook WhatsApp (formato Meta)
  com idempotência por message id.
- `src/pix.js` — provedor Pix **mock** com a interface do provedor real.
- `test/agente.test.js` — fluxo completo, preço com adicionais/taxa,
  confirmação obrigatória, idempotência, handoff, anti-flood, horário.

## Regra central

Preço, taxa e total são **sempre recalculados do catálogo** pelas ferramentas.
Nenhum valor vem de texto livre — a IA conversa e chama ferramentas; quem
calcula é o código.

## O que é mock / não existe ainda

- Pix é fictício (código não pagável). Pagamento confirmado é chamada manual.
- Estado em memória (some ao reiniciar). Sem banco, sem LLM, sem envio de
  mensagem WhatsApp — só o parse do webhook recebido.
- Catálogo é exemplo genérico, não é o cardápio de nenhum restaurante real.

## Próximos passos para ligar de verdade

1. **WhatsApp oficial** (Meta Cloud API direto ou BSP): número do restaurante,
   webhook público chamando `processar_webhook_meta`, envio de respostas e
   templates de status fora da janela de 24h.
2. **Pix real**: implementar `criarCobranca` num PSP/banco e ligar o webhook
   do provedor em `confirmar_pagamento`.
3. **Núcleo foodflow**: trocar catálogo em memória pelo banco multi-tenant
   (cardápio, pedidos, painel cozinha/entregador/admin) e persistir carrinho,
   pedidos e idempotência.
4. **LLM com ferramentas**: a IA recebe as funções acima como tools; system
   prompt com tom do restaurante e regra de nunca inventar preço.
