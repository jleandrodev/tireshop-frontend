# ADR 0012 — Serviços de terceiros atrás de portas

- **Status:** Aceito
- **Data:** 26/11/2026 · **Revisto:** 02/12/2026 (mapa direto, T-1431)

## Contexto

Avaliações (Trustvox), mapas (Google), vídeo (YouTube) e, no futuro, pagamento e análise dependem de terceiros. No protótipo as avaliações são ilustrativas e o acesso à Trustvox ainda não foi liberado.

## Decisão

Nenhum componente fala com terceiro direto. Avaliações entram pela porta `AvaliacoesGateway`, com adaptador HTTP para a API da TireShop (que decide como integrar a Trustvox). Vídeo é um componente de **capa clicável**: mostra imagem e só carrega o `iframe` após a interação. O **mapa** aparece direto, como no protótipo, num `iframe` com `loading="lazy"`: o navegador só o pede quando a seção se aproxima da tela (revisão de 02/12/2026). O que é ilustrativo hoje fica marcado no contrato (`ilustrativo: true`) e na documentação do endpoint.

## Alternativas consideradas

| Alternativa | Por que não |
|---|---|
| Embutir o widget da Trustvox | Tira o controle de layout e de desempenho; pode ser adotado depois trocando o adaptador. |
| Carregar o vídeo na abertura | Pesa o LCP e envia dados a terceiros antes da interação. |
| Mapa também com capa clicável (decisão original) | Antes do toque a área ficava uma caixa vazia, lida pelo cliente como "mapa que não funciona". Trocada em 02/12/2026. |

## Consequências

- Trocar de fornecedor é trocar um adaptador.
- Páginas leves.
- Nas páginas de loja e no hub, o navegador contata o Google ao carregar a seção do mapa, antes de qualquer ação: é um ponto de LGPD e cookies para o cliente decidir (dúvida D15).
- A API do cliente precisa expor as avaliações (dúvida D4 do PRD).

## Como verificar

e2e: zero `iframe` antes do clique fora das páginas com mapa; nelas, um só, do Google Maps e com `loading="lazy"`; teste do adaptador de avaliações com fixture.

Testes (T-1315): [`tests/e2e/auditoria-carga.spec.ts`](../../tests/e2e/auditoria-carga.spec.ts).
