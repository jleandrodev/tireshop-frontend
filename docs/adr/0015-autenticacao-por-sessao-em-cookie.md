# ADR 0015 — Autenticação por sessão em cookie HttpOnly, definida pela API

- **Status:** Proposto (depende do time de backend)
- **Data:** 02/12/2026

## Contexto

A área logada (P10 a P14) entrou no escopo nos ajustes de QA de 02/12/2026. Não há contrato de
autenticação do backend: os endpoints de conta deste repositório são uma **proposta**. O frontend é
SSR (ADR 0001): para o servidor renderizar uma página de conta, a credencial precisa acompanhar o
pedido da página. O carrinho já usa um cookie de sessão definido pela API.

## Decisão

- A sessão é um cookie `HttpOnly`, `Secure`, `SameSite=Lax`, emitido e invalidado pela API
  (`POST` e `DELETE /conta/sessao`). O frontend nunca lê, grava nem recebe token.
- Pedido sem sessão válida a um endpoint de conta responde 401; o `ClienteHttp` o traduz em
  `NaoAutorizado`, e a tela volta ao login levando o destino em `?voltar=` (só caminhos do próprio
  site).
- As rotas de conta têm middleware que pergunta a sessão no servidor e respondem com
  `cache-control: private, no-store`. Ficam fora do índice e do sitemap.
- Nas páginas públicas, com cache compartilhado, o HTML sai sempre como o de visitante: o nome no
  cabeçalho é preenchido no navegador, depois de montar.
- Nenhum dado pessoal vai para `localStorage` ou `sessionStorage`. O CPF chega mascarado da API.
- Nenhuma tela mostra credencial, e nenhuma resposta a devolve. A conta de demonstração existe só no
  mock; o acesso dela é passado por fora, nas instruções enviadas a quem vai validar.

## Alternativas consideradas

| Alternativa | Por que não |
|---|---|
| Token (JWT) guardado pelo JavaScript | Exposto a XSS e invisível para o SSR sem repetir o token em cookie. |
| Sessão guardada no servidor Nuxt (BFF) | Cria estado e segredo no frontend; a regra de identidade é do backend. |

## Consequências

- A API precisa ficar no mesmo site que o frontend (ou em subdomínio com cookie compartilhado) e
  repassar `Set-Cookie`; com origem diferente, precisa de CORS com credenciais.
- Proteção contra CSRF fica a cargo da API (`SameSite=Lax` cobre o caso comum; formulários só usam
  JSON). Limite de tentativas de login também é da API.
- Se o backend adotar outro mecanismo, mudam o adaptador `http-conta-gateway.ts`, o mock e este ADR;
  o domínio e as telas ficam.

## Como verificar

`tests/e2e/conta.spec.ts` (redirecionamento no servidor, `no-store`, cookie `HttpOnly`, nada no
armazenamento do navegador, HTML público sem nome) e `server/api/mock/conta/conta.spec.ts`.
