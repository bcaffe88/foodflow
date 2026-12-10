# FoodFlow MVP — pacote de produção (Railway + Stripe + n8n)

Servidor HTTP Node sem dependências. **Nenhum segredo fica no código**: tudo vem
de variáveis de ambiente. Sem as variáveis, Stripe e n8n rodam em modo mock
(nenhuma cobrança, nenhum envio) — o `/health` mostra o modo de cada um.

## Rotas

| Rota | Função |
|---|---|
| `GET /health` | saúde + modo stripe/n8n |
| `GET /webhooks/whatsapp` | verificação Meta (`hub.challenge`) |
| `POST /webhooks/whatsapp` | mensagens Meta, idempotência por message id |
| `POST /webhooks/stripe` | confirma pagamento → pedido `aceito` |
| `POST /api/pedido/<ferramenta>` | ferramentas do agente (abaixo) |
| `GET /api/status/:id` | status do pedido |

Ferramentas: `listar-categoria`, `buscar-item`, `adicionar`, `remover`,
`resumo`, `calcular-entrega`, `fechar`, `gerar-pix`, `gerar-pagamento`
(sessão Stripe Pix/cartão), `avancar-status`, `chamar-humano`.
Se `API_KEY` estiver definida, `/api/pedido/*` exige header `x-api-key`.

Eventos enviados ao n8n: `pedido_criado`, `pagamento_confirmado`,
`status_mudou`, `handoff_humano` (retry simples; falha não bloqueia o pedido).

## Variáveis de ambiente (Railway → serviço → Variables)

Nomes em `.env.example`. Valores reais só no Railway, nunca no Git:

- `NODE_ENV=production`
- `PUBLIC_BASE_URL` — URL pública do serviço (ex.: `https://foodflow.up.railway.app`)
- `STRIPE_SECRET_KEY` — chave secreta Stripe (comece com a de **teste** `sk_test_...`)
- `STRIPE_WEBHOOK_SECRET` — segredo do webhook Stripe (`whsec_...`)
- `N8N_WEBHOOK_URL` — URL do webhook do workflow n8n na Railway
- `WHATSAPP_VERIFY_TOKEN` — token que você inventa e repete na Meta
- `API_KEY` — opcional, protege `/api/pedido/*`
- `DATABASE_URL` — Postgres (referencie o serviço Postgres do projeto Foodflow:
  `${{Postgres.DATABASE_URL}}`). Com ela, carrinhos/pedidos/mensagens/handoffs
  persistem nas tabelas `foodflow_*` por `tenant_id`; sem ela, memória.
  O `/health` mostra `persistencia: "postgres" | "memoria"`.
- `PORT` — a Railway injeta sozinha

## Passo a passo do deploy

1. **Railway**: novo serviço a partir deste repositório/pasta. O `railway.toml`
   já define start (`npm start`) e healthcheck (`/health`). Gere o domínio
   público e copie para `PUBLIC_BASE_URL`.
2. **Stripe**: Developers → Webhooks → Add endpoint:
   `https://SEU-DOMINIO/webhooks/stripe`, eventos
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
   `payment_intent.succeeded`. Copie o signing secret para
   `STRIPE_WEBHOOK_SECRET` e a secret key para `STRIPE_SECRET_KEY`.
   Sem `STRIPE_WEBHOOK_SECRET`, em produção o webhook é **recusado** (503).
3. **n8n (Railway)**: crie um workflow com nó Webhook (POST), ative e copie a
   Production URL para `N8N_WEBHOOK_URL`. O corpo é `{ tipo, em, dados }`.
4. **WhatsApp Meta**: no app da Meta, webhook
   `https://SEU-DOMINIO/webhooks/whatsapp` com o mesmo `WHATSAPP_VERIFY_TOKEN`,
   assinando o campo `messages`. (Envio de respostas/LLM ainda não estão
   neste pacote — só recebimento + ferramentas via API.)
5. Redeploy e confira `GET /health`: `stripe: "real"`, `n8n: "real"`.

## Como testar

```bash
npm test          # testes locais (mock, sem rede externa)
npm start         # sobe na porta 3000 (ou $PORT)
curl localhost:3000/health
```

Teste de ponta a ponta com Stripe em modo teste: feche um pedido via
`/api/pedido/fechar` (confirmado=true), peça `/api/pedido/gerar-pagamento`,
pague na página de checkout com cartão de teste, e confira
`GET /api/status/PED-0001` → `aceito` e o evento no n8n.

## Limites honestos deste pacote

- Persistência Postgres multi-tenant pronta (tabelas `foodflow_*`, chaveadas por
  `tenant_id`), mas só ativa com `DATABASE_URL` configurada no serviço; sem ela
  o estado segue em memória e restart apaga carrinhos/pedidos.
- Catálogo ainda é o de exemplo; trocar pelo cardápio real do restaurante.
- Sem LLM nem envio WhatsApp neste pacote: a IA/n8n chama as ferramentas via API.
- Nunca use chave Stripe real antes de validar tudo com chave de teste.
