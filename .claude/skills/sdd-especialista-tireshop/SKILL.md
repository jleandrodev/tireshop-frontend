---
name: sdd-especialista-tireshop
description: Especialista no projeto TireShop e neste repositório (negócio, arquitetura hexagonal em layers Nuxt, contratos da API, mock, marca, testes, CI, armadilhas conhecidas). Use antes de escrever PRD, spec ou código aqui, e sempre que a pergunta for "onde isso fica", "como se faz X neste projeto" ou "o que essa mudança afeta".
---

# Especialista TireShop

## O negócio

A TireShop vende pneus e peças automotivas pelo e-commerce e tem 5 lojas físicas com oficina. Este
repositório é o **frontend novo** do site: Home, listagem, produto, busca de pneus por medida ou
veículo, comparador, carrinho, área do cliente, lojas, blog, landing pages, políticas e institucional.
O backend é do cliente e ainda não existe aqui: o app roda sobre um servidor de mocks que segue o
contrato. Checkout está fora do escopo.

Interessados que aparecem nas demandas: a TireShop (cliente), a liveSEO (SEO e GEO), o dev de backend
e a agência que conduz o projeto.

## A stack em cinco linhas

- Nuxt 4 com SSR, TypeScript strict, Vitest e Playwright, pnpm dentro de Docker.
- Um contexto de domínio por pasta em `layers/`, hexagonal: `domain` ← `application` ← `ui`; `adapters` implementa as portas.
- HTTP só em `adapters/http`, com schema Zod e mapper. A tela nunca vê DTO.
- O mock é um servidor Nitro em `server/api/mock/`, servindo `mocks/fixtures/`.
- CSS do protótipo com classes `ts-*` e tokens. Sem Tailwind, sem biblioteca de componentes.

## Onde está a verdade

Leia a fonte; esta skill só diz qual é. Se ela e a fonte discordarem, vale a fonte.

| Pergunta | Fonte |
|---|---|
| Regras para a IA, git, PR | [AGENTS.md](../../../AGENTS.md) |
| Camadas, padrões e antipadrões | [docs/architecture.md](../../../docs/architecture.md) |
| Por que foi decidido assim | [docs/adr/](../../../docs/adr/README.md) |
| Linguagem ubíqua e contextos | [docs/domain/](../../../docs/domain/context-map.md) |
| Contrato da API | [docs/api/openapi.yaml](../../../docs/api/openapi.yaml) e `docs/api/endpoints/` |
| Como se testa | [docs/testing.md](../../../docs/testing.md) |
| Escopo e dúvidas do cliente | [docs/prd.md](../../../docs/prd.md) e [docs/pendencias.md](../../../docs/pendencias.md) |
| O que já foi construído | [specs/roadmap.md](../../../specs/roadmap.md) e `specs/NN-*/` |

## Referências desta skill

Abra só a que a pergunta pede:

- [referencias/mapa-do-repositorio.md](referencias/mapa-do-repositorio.md): onde cada coisa fica e qual contexto é dono de quê.
- [referencias/receitas.md](referencias/receitas.md): endpoint novo, página nova, componente novo, campo novo.
- [referencias/armadilhas.md](referencias/armadilhas.md): o que já quebrou aqui e como evitar.

## Como responder a uma consulta

Quando outra skill (PRD, spec, dev) ou o dev pedir o seu parecer sobre uma demanda, entregue:

1. **Já existe:** componentes, casos de uso, endpoints e rotas que resolvem parte, com o caminho. Procure
   no código antes de propor algo novo; este projeto tem muito pronto.
2. **Contexto dono:** em qual layer a mudança mora e quais outras ela toca.
3. **Contrato:** se precisa de endpoint ou campo novo, se é aditivo ou quebra quem consome.
4. **Riscos:** SEO (URL, indexação, JSON-LD), acessibilidade, marca, LGPD, armadilhas que se aplicam.
5. **Dúvidas:** o que só o dev ou o cliente pode responder.

Cite caminhos que você abriu. O que você supõe sem ter conferido, diga que supõe.
