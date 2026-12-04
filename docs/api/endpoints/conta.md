# Conta (PROPOSTA ao backend)

Nenhum destes endpoints foi confirmado pelo time de backend: são a proposta do frontend para a área
logada (ADR 0015). Schemas e exemplos em [openapi.yaml](../openapi.yaml), tag **Conta**.

## Sessão

Cookie `ts_conta`: `HttpOnly`, `Secure`, `SameSite=Lax`, emitido e apagado pela API. Todo endpoint
abaixo de "Dados da conta" responde **401** (`application/problem+json`) sem sessão válida. Toda
resposta com dado de pessoa leva `cache-control: private, no-store`.

| Endpoint | Corpo | Resposta | Erros |
|---|---|---|---|
| `GET /conta/sessao` | — | `Sessao`: `cliente` ou `null` | — |
| `POST /conta/sessao` | `{ email, senha }` | `Sessao` + cookie | 401 credenciais; 422 |
| `DELETE /conta/sessao` | — | `Sessao` anônima, cookie apagado | — |
| `POST /conta/cadastro` | nome, e-mail, CPF (11 dígitos), telefone, senha | 201 `Sessao` + cookie | 422 por campo (inclui e-mail em uso) |
| `POST /conta/recuperar-senha` | `{ email }` | `{ mensagem }`, igual exista ou não a conta | 422 |

## Dados da conta

| Endpoint | Corpo | Resposta | Erros |
|---|---|---|---|
| `GET /conta/perfil` | — | `Perfil` (CPF mascarado) | 401 |
| `PUT /conta/perfil` | nome, e-mail, telefone | `Perfil` | 401, 422 |
| `PUT /conta/senha` | `{ senhaAtual, novaSenha }` | `{ mensagem }` | 401, 422 |
| `GET /conta/pedidos` | — | lista de resumos, do mais novo ao mais antigo | 401 |
| `GET /conta/pedidos/{numero}` | — | pedido completo | 401, 404 (inclusive pedido de outra pessoa) |
| `GET /conta/enderecos` | — | lista | 401 |
| `POST /conta/enderecos` | endereço | 201 lista atualizada | 401, 422 |
| `PUT /conta/enderecos/{id}` | endereço | lista atualizada | 401, 404, 422 |
| `DELETE /conta/enderecos/{id}` | — | lista atualizada | 401, 404 |

Valores em `Dinheiro` (centavos). Os links de documento (`documentos[].url`) devem exigir a mesma
sessão.

## A decidir com o backend

- Mecanismo de sessão, prazo e proteção contra CSRF; limite de tentativas de login.
- Como o cliente do site atual entra na loja nova (migração de senha).
- Página de redefinição de senha (o link do e-mail) e confirmação de e-mail no cadastro.
- Se o carrinho anônimo passa para a conta no login.
