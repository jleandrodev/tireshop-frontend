# Receitas

A ordem das tasks é sempre de dentro para fora: domínio → aplicação → adaptador → mock → ui → e2e.
Antes de seguir uma receita, abra um caso igual já pronto e copie a forma dele. O módulo
`specs/21-landing-page/` é o exemplo mais recente de fatia completa (contrato novo até a página).

## Endpoint novo

1. Entidade ou value object em `layers/<ctx>/domain/`, com teste e fábrica em `__fabricas__/`.
2. Porta em `domain/portas.ts` e caso de uso em `application/`, testado com porta falsa de `__falsos__/`.
3. `*.schema.ts`, `*.mapper.ts` e o repositório em `adapters/http/`.
4. Exemplo em `docs/api/examples/`, caminho e schemas em `docs/api/openapi.yaml`, texto em `docs/api/endpoints/<ctx>.md`.
5. `bin/pnpm mocks:sincronizar` e a rota em `server/api/mock/`.
6. Operação em `tests/contract/_inventario.ts`.
7. Ligação em `app/plugins/` e exposição no `index.ts` do contexto, se outro contexto ou a página usa.
8. Se o backend do cliente ainda não conhece o endpoint: proposta em `docs/pendencias.md`, seção "Propostas ao backend" (numeração `P<n>`, continue a existente).

## Campo novo em endpoint existente

Schema Zod, `openapi.yaml` e exemplo mudam **na mesma task**. Depois mapper, entidade e
`mocks:sincronizar`. Diga se é aditivo. Campo removido, tipo trocado ou obrigatório novo quebra quem
consome: isso é dúvida para o dev antes de escrever.

## Página nova

1. Rota em `layers/shared/` (`rotas.ts`) com teste. Nenhum componente escreve URL.
2. Página fina em `app/pages/`: chama caso de uso com `useAsyncData`, monta blocos, chama os metadados.
3. Metadados (título, descrição, canônica, migalhas, JSON-LD) por função testada, não na página.
4. Os quatro estados: carregando, sucesso, vazio, erro. 404 para recurso inexistente.
5. Decida indexação e sitemap. Página pessoal ou de exemplo é `noindex` e fica fora do sitemap.
6. Registre em `tests/e2e/_paginas-modelo.ts` para entrar nas invariantes e auditorias, e escreva o e2e em 1440 e 390 px.

## Componente novo

1. Procure antes em `layers/*/ui/components/`; prefira uma prop opcional em um que existe.
2. Recebe dados por props e emite eventos. Não busca, não calcula regra de negócio.
3. Teste de componente por estado; interativo tem teste de teclado e ARIA.
4. Classes `ts-*` e tokens. Nenhuma cor literal; verde só em seguir, comprar ou confirmar.
5. Alvo de toque de 44 px, imagem com `width`, `height` e `alt`.

## Regra de negócio nova

Vai no `domain/`, em TypeScript puro, com o teste de unidade na primeira task. Preço, desconto e
parcela não se calculam no frontend: a API manda, o front formata.
