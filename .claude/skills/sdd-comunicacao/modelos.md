# Modelos

Exemplos de **tom e formato**, com uma feature fictícia (cupom de aniversário, módulo 90). O conteúdo
não é modelo: não reaproveite requisitos, números, premissas ou nomes daqui. A estrutura completa do
PRD, da spec e das tasks está nos templates de `sdd-prd` e `sdd-spec`.

## Requisito funcional e critério de aceite (PRD)

> | RF001 | O campo de cupom recusa um cupom de aniversário fora do mês do cliente e diz o mês em que ele vale. | HU001 |
>
> **CA001 · Cupom fora do mês** (RF001)
> - **Dado** um cupom de aniversário válido em março
> - **Quando** o aplico em maio
> - **Então** o cupom não entra e vejo "Este cupom vale em março"

## Requisito técnico (spec)

> | REQ-90-01 | `validarJanela(cupom, hoje)` devolve `CupomForaDoMes` com o mês de validade quando `hoje` está fora dele. | RF001 |

## Task

> ### [ ] T-9001 · O cupom de aniversário só vale no mês dele
>
> - **Requisito:** REQ-90-01
> - **Camada:** domínio
> - **Teste primeiro:** `layers/<ctx>/domain/cupom-de-aniversario.spec.ts`
>   - cupom de março, aplicado em 31 de março, é aceito
>   - cupom de março, aplicado em 1º de abril, devolve `CupomForaDoMes` com o mês 3
> - **Pronto quando:** a função recebe a data por parâmetro e não lê o relógio.
> - **Arquivos:** `layers/<ctx>/domain/cupom-de-aniversario.ts`, `layers/<ctx>/domain/cupom-de-aniversario.spec.ts`

## Mensagem do gate (orquestrador → dev)

> O PRD do cupom de aniversário está pronto para você validar: `specs/90-cupom-de-aniversario/prd.md`.
>
> **O que será entregue**
> - O cupom só entra no mês de aniversário do cliente (RF001).
> - Fora do mês, o cliente vê em que mês ele vale (RF002).
>
> **Como vamos saber que está pronto**
> - Cupom de março aplicado em maio mostra "Este cupom vale em março" (CA001).
>
> **Fora do escopo:** envio do cupom por e-mail.
>
> **Preciso da sua resposta em 1 ponto**
> 1. Cliente sem data de nascimento pode usar o cupom? Se você não disser, assumo que não (afeta RF001).
>
> Posso seguir para a spec com esse PRD, ou quer ajustar algo?

## Relato "Task entregue"

> **T-9001 entregue** (1 de 4): o cupom de aniversário só vale no mês dele.
> - Vermelho: `bin/pnpm test layers/<ctx>/domain/cupom-de-aniversario.spec.ts` → `expected undefined to be 3`
> - Verde: 2 testes passando
> - Code review: 1 achado corrigido (virada de ano), 0 pendências
> - Commit: `a1b2c3d feat(T-9001): restrict the birthday coupon to its month`
>
> Próxima: T-9002.

## Corpo do PR

> ## O que entrega
> O cupom de aniversário é aceito só no mês do cliente, com aviso fora dele.
>
> ## Rastreabilidade
> PRD, spec e validação em `specs/90-cupom-de-aniversario/`. T-9001 a T-9004.
>
> ## Como foi verificado
> lint, format, typecheck, lint de marca, testes de unidade e e2e em 1440 e 390 px.
>
> ## Atenção na revisão
> Campo novo `validoNoMes` no contrato de cupom (aditivo, proposto ao backend).

## Relatório final (orquestrador → dev)

> O cupom de aniversário está na `main` (PR #000, CI verde).
>
> - **Entregue:** os 2 requisitos e os 3 critérios de aceite do PRD, em 4 tasks.
> - **Onde ver:** `bin/pnpm dev` e o campo de cupom em `/<rota>`.
> - **Para o backend:** campo novo `validoNoMes`, proposta em `docs/pendencias.md`.
> - **Não verificado:** com a API real, que ainda não existe.
> - **Pendências:** nenhuma.
