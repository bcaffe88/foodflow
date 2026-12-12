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
| `GET /api/status/:id` | status do pedido (ID `PED-<uuid>`, não enumerável) |
| `POST /api/restaurantes` | cadastro de restaurante (plataforma, `x-api-key`); devolve token do tenant **uma vez** |
| `GET /configuracoes/<tenant>` | página do restaurante (só tenant cadastrado; sem expor créditos) |
| `POST /api/tenant/<tenant>/configuracoes` | salvar chaves/perfil (token do restaurante `x-tenant-token` ou plataforma) |
| `GET/POST /api/tenant/<tenant>/catalogo` | cardápio próprio do tenant (persistido) |
| `POST /api/tenant/<tenant>/catalogo/itens` | adicionar/atualizar um item do cardápio |
| `DELETE /api/tenant/<tenant>/catalogo/itens/<itemId>` | remover item |
| `POST /api/tenant/<tenant>/token/rotacionar` | novo token do restaurante (o antigo morre) |

Ferramentas: `listar-categoria`, `buscar-item`, `adicionar`, `remover`,
`resumo`, `calcular-entrega`, `fechar`, `gerar-pix`, `gerar-pagamento`
(sessão Stripe Pix/cartão), `avancar-status`, `chamar-humano`.
Se `API_KEY` estiver definida, `/api/pedido/*` exige header `x-api-key`
(plataforma) ou `x-tenant-token` do restaurante do pedido. Passe `tenantId`
no corpo para operar no cardápio/pedido daquele restaurante; sem `tenantId`,
vale o restaurante padrão, Wilson Pizzas Forno a Lenha (`wilson-pizza`).
O webhook WhatsApp resolve o tenant por `?tenant_id=`, pelo
`phone_number_id` da Meta cadastrado no perfil (`whatsappPhoneNumberId`),
ou cai no restaurante padrão.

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
`GET /api/status/PED-<uuid>` → `aceito` e o evento no n8n.

## Limites honestos deste pacote

- Persistência Postgres multi-tenant pronta (tabelas `foodflow_*`, chaveadas por
  `tenant_id`), mas só ativa com `DATABASE_URL` configurada no serviço; sem ela
  o estado segue em memória e restart apaga carrinhos/pedidos.
- Cardápio é por tenant: cadastre em `POST /api/tenant/<tenant>/catalogo`
  (itens com `precoCentavos` ou `preco` em reais, `taxasEntrega` por bairro);
  fica persistido no perfil do tenant. Sem cardápio cadastrado, o pedido
  daquele tenant é recusado (`catalogo_nao_cadastrado`) — nunca cai em outro restaurante.
- Sem LLM nem envio WhatsApp neste pacote: a IA/n8n chama as ferramentas via API.
- Nunca use chave Stripe real antes de validar tudo com chave de teste.

## Vendas: pagamentos, onboarding, prompt e créditos

- **Assinatura FoodFlow** = Stripe da plataforma (`STRIPE_SECRET_KEY`/`STRIPE_WEBHOOK_SECRET`
  do ambiente + `STRIPE_PRICE_ID_ASSINATURA`); rota `POST /api/assinatura/checkout`.
- **Pedidos** = Stripe de **cada restaurante**: a chave do tenant fica cifrada
  (AES-256-GCM, chave da plataforma em `TENANT_KEYS_ENCRYPTION_KEY` — obrigatória
  em produção para salvar chaves de clientes) e nunca é exibida/logada.
  Sem chave do restaurante, o pedido segue sem pagamento online, com aviso claro.
- **Onboarding**: `POST /api/restaurantes` (plataforma) cadastra e devolve o
  token do restaurante uma única vez (guardamos só o hash). Com ele
  (`x-tenant-token`), o restaurante salva as próprias chaves e o cardápio em
  `GET /configuracoes/<tenant>` — página pt-BR com passo a passo para obter a
  chave em dashboard.stripe.com/apikeys e, opcional, a chave OpenAI em
  platform.openai.com/api-keys. A página não cria tenant nem mostra créditos.
- **Prompt por restaurante**: perfil (nome, horário, tom, regras, cardápio) gera
  o system prompt (`GET /api/tenant/<tenant>/prompt`); eventos n8n levam
  `tenant_id`, `restaurante` e, em `mensagem_recebida`, o `system_prompt`.
  O n8n não usa API do cliente.
- **Créditos**: saldo por restaurante (inicial `FOODFLOW_CREDITOS_INICIAIS`, padrão 50),
  débito de 1 por mensagem WhatsApp, bloqueio amigável ao zerar, recarga manual em
  `POST /api/tenant/<tenant>/creditos/recarregar` (admin, `x-api-key`).
  Com chave OpenAI própria, não debita créditos.
- Rotas sensíveis em produção sem `API_KEY` ficam fechadas (401).

## Acesso: restaurante, entregador e consumidor

Fluxos restaurados do FoodFlow antigo, com senha só como hash scrypt e
sessão opaca (cookie HttpOnly; no banco, só o sha256 do token):

- Login: `/login/restaurante`, `/login/entregador`, `/login/consumidor`
- Cadastro: `/cadastro/restaurante`, `/cadastro/entregador`, `/cadastro/consumidor`
- Painéis: `/painel/restaurante` (fila de pedidos, status, atribuir entregador,
  links de cardápio/configurações), `/painel/entregador` (entregas atribuídas,
  sair/entregue), `/painel/consumidor` (meus pedidos)
- API: `POST /api/auth/cadastro/<papel>`, `POST /api/auth/login`,
  `POST /api/auth/logout`, `GET /api/auth/me`, `GET /api/painel/<papel>`
  (compatível também com `POST /api/auth/register` e `/api/auth/register-driver`)
- Restaurante novo cria a própria loja no cadastro; vincular conta a loja já
  cadastrada (ex.: Wilson Pizzas Forno a Lenha, `wilson-pizza`) exige o token
  do restaurante. Usuários e sessões persistem em `foodflow_usuarios` e
  `foodflow_sessoes` no Postgres.


## Marketplace (Ver cardápios)

- `GET /` — home de vendas: lista restaurantes cadastrados reais e CTA de
  cadastro do restaurante (R$ 297/mês). Nenhum restaurante é o produto.
- `GET /cardapios` (alias `/restaurantes`) — todos os restaurantes
  cadastrados com cardápio publicado; `GET /api/cardapios` — mesmo dado em
  JSON público (sem token, créditos ou segredos).
- Termo canônico: **entregador** (`/login/entregador`, `/cadastro/entregador`,
  `/painel/entregador`). URLs antigas com `motoboy` redirecionam (301) e as
  APIs legadas continuam aceitas para não quebrar contas/pedidos antigos.
- Observabilidade: toda resposta leva `X-Request-Id`; em produção cada
  requisição gera log JSON (método, caminho sem query, status, duração),
  sem corpo/PII. Desligar: `FOODFLOW_LOG_REQUESTS=0`.
