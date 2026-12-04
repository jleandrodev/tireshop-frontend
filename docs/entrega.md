# Entrega

Os seis critérios de aceite da seção 8 do [PRD](prd.md), com a prova de cada um. `bin/pnpm
entrega:conferir` roda as provas e imprime este checklist com o resultado (CA-13-12).

| # | Critério | Prova |
|---|---|---|
| 1 | Todas as telas do escopo passam nos e2e, em 1440 px e 390 px | `bin/pnpm test:e2e` (projetos `computador` e `celular`) |
| 2 | Toda task de `specs/` está concluída, e nenhuma foi fechada sem teste | [`tests/infra/specs.spec.ts`](../tests/infra/specs.spec.ts) |
| 3 | `pnpm test` e `pnpm test:e2e` passam do zero, com o servidor de mocks | `bin/pnpm test:cobertura` e `bin/pnpm test:e2e` (jobs Testes e E2E do CI) |
| 4 | Todo endpoint do OpenAPI tem fixture que valida no schema | [`tests/contract/`](../tests/contract/adaptadores.spec.ts) |
| 5 | Backend falso em outra URL funciona sem alterar código | `bin/pnpm test:e2e:backend-externo` ([`troca-de-backend.spec.ts`](../tests/e2e/troca-de-backend.spec.ts)) |
| 6 | A documentação reflete o código | [`tests/infra/documentacao.spec.ts`](../tests/infra/documentacao.spec.ts), mais revisão do líder técnico |

## O que não está provado aqui

Depende do cliente ou do backend real (detalhe e responsáveis em [pendencias.md](pendencias.md) e na
seção 10 do [PRD](prd.md)):

- URL e credenciais da API real, autenticação (D1) e CORS no ambiente do cliente;
- onde a imagem roda, CDN e domínio (D8); indexação (`NUXT_PUBLIC_INDEXAVEL=true`) só no domínio oficial;
- sitemap sem as páginas de produto (falta um endpoint para listá-las);
- Lighthouse contra a API real e a decisão de tornar o orçamento bloqueante;
- teste manual com leitor de tela (roteiro no [README](../README.md));
- URL do checkout, conteúdo e artes que faltam (D12, D13);
- os contratos propostos de conta e contato (`/conta/**`, `POST /contato`, ADR 0015).
