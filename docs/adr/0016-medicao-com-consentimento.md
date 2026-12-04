# ADR 0016 — Medição só com consentimento, atrás de uma porta

- **Status:** Aceito
- **Data:** 04/12/2026

## Contexto

O site atual carrega o Google Tag Manager e outras tags ao abrir, sem perguntar. O site novo precisa
de Analytics e anúncios, e a LGPD pede escolha real. O checkout fica fora deste repositório.

## Decisão

As telas registram eventos na porta `Medidor` (`layers/shared`). Um único plugin, no navegador, liga
a porta ao adaptador do `dataLayer` e carrega o `gtm.js` **depois do aceite** e só com
`NUXT_PUBLIC_GTM_ID` preenchido (Consent Mode v2 em modo básico, sem `noscript`). Os eventos não têm
campo para dado pessoal, e os endereços são saneados por lista do que pode passar.

## Alternativas consideradas

| Alternativa | Por que não |
|---|---|
| Carregar o GTM sempre, com o consentimento negado (modo avançado) | Contata o Google antes da escolha. |
| Módulo de GTM pronto para o Nuxt | Dependência nova para um trecho pequeno, e sem o controle do momento de carregar. |
| Cada tela chamar `dataLayer.push` | Sem tipo, sem teste e sem um lugar para barrar dado pessoal. |

## Consequências

- Sem aceite não há medição: os números serão menores que os do site atual.
- O que o GTM carrega (Meta, Clarity) é configurado fora do código ([tracking.md](../tracking.md)).
- Evento novo é um tipo novo, com teste.

## Como verificar

[`tests/e2e/medicao.spec.ts`](../../tests/e2e/medicao.spec.ts) e os testes de `layers/shared`.
