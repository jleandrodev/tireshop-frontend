# Spec 17 — Medição

| | |
|---|---|
| Marco | M9 |
| Contexto do domínio | [shared kernel](../../docs/domain/shared-kernel.md) |
| Telas do protótipo | `home.html` (aviso de cookies) |
| ADRs que se aplicam | 0002, 0012, 0016 |
| Depende de | Módulos 00 a 16 |

## 1. Objetivo

Medir o uso do site com o Google Tag Manager que a loja já tem, só com o aceite de quem visita, com
os eventos de comércio do GA4 e sem dado pessoal. O plano está em
[tracking.md](../../docs/tracking.md).

## 2. Requisitos

| Id | Requisito | RF do PRD |
|---|---|---|
| REQ-17-01 | O aviso oferece "Aceitar" e "Recusar" com o mesmo alcance; a escolha é lembrada sem dado pessoal e pode ser revista pelo rodapé, no site e na loja (onde nada é verde). | RF-28, RF-18, RNF-08 |
| REQ-17-02 | Sem aceite nada é medido nem pedido a terceiros; com aceite, Consent Mode v2 e o GTM de `NUXT_PUBLIC_GTM_ID`. | RF-28, RNF-08 |
| REQ-17-03 | Os eventos de [tracking.md](../../docs/tracking.md), seção 3, chegam ao `dataLayer` no formato do GA4, depois de a ação dar certo. | RF-29 |
| REQ-17-04 | Nenhum evento nem endereço medido leva dado pessoal, número de pedido ou texto digitado. | RF-29, RNF-08 |
| REQ-17-05 | O que há em produção, o contrato do `purchase` e o checklist do contêiner estão documentados. | RF-29 |

## 3. Critérios de aceite

**CA-17-01 · Recusar**
- **Dado** a primeira visita
- **Quando** toco em "Recusar"
- **Então** o aviso some, o `dataLayer` fica vazio e nenhum terceiro é chamado

**CA-17-02 · Aceitar**
- **Dado** a primeira visita
- **Quando** toco em "Aceitar"
- **Então** o consentimento é concedido e a página atual é medida

**CA-17-03 · Comprar**
- **Dado** o aceite
- **Quando** compro um pneu e a API confirma
- **Então** há um `add_to_cart` com o código, o preço e a quantidade

**CA-17-04 · Endereços**
- **Dado** `/entrar?voltar=/minha-conta/pedidos/TS-100377`
- **Quando** a página é medida
- **Então** o número do pedido e o `voltar` não aparecem

**CA-17-05 · Mudar de ideia**
- **Dado** uma escolha feita
- **Quando** toco em "Preferências de cookies"
- **Então** o aviso volta; na loja, sem botão verde

## 4. Contratos

Sem endpoint novo. O contrato é o `dataLayer` ([tracking.md](../../docs/tracking.md)).

## 5. Estados de tela

| Bloco | Sem escolha | Aceito | Recusado |
|---|---|---|---|
| Aviso de cookies | Aparece | Some | Some |

## 6. Regras de marca, acessibilidade e SEO do módulo

- "Aceitar" é o único verde do aviso, e na loja não há verde.
- Os botões têm alvo de 44 px.

## 7. Fora do escopo

- Configurar o contêiner do GTM e publicar versões nele.
- O evento `purchase` e o checkout (outro sistema).
- Consentimento por categoria (D15).
