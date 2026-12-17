# Checklist de validação

Cada item não atendido é um achado `[bloqueia]`, salvo os marcados como aviso.

## Cobertura do PRD

- [ ] Todo `RF` do PRD tem ao menos um `REQ-NN-xx`.
- [ ] Todo `CA` do PRD tem ao menos uma task cujo teste o prova.
- [ ] Os valores, textos, limites e mensagens citados no PRD são os mesmos na spec.
- [ ] Os casos de vazio e de erro dos CA têm teste próprio.
- [ ] Nada na spec ou nas tasks entrega o que o PRD pôs em "Fora do escopo".
- [ ] Nenhuma task entrega comportamento que nenhum RF pediu.

## Pronta para implementar

- [ ] Toda task tem `Requisito`, `Camada` (uma só), `Teste primeiro`, `Pronto quando` e `Arquivos`.
- [ ] Todo `Teste primeiro` tem o caminho do arquivo entre crases e casos com entrada e resultado.
- [ ] As dependências apontam para trás; dá para executar de cima para baixo.
- [ ] Os arquivos existentes citados existem de fato no repositório (confira).
- [ ] O que a spec diz reaproveitar existe e faz o que ela diz (confira abrindo).
- [ ] Não sobrou decisão de arquitetura ou de requisito para quem for implementar.
- [ ] Aviso: task com mais de uns 6 casos de teste provavelmente são duas.

## Aderência ao repositório

- [ ] As camadas respeitam `docs/architecture.md`: regra de negócio no domínio, HTTP só em adaptador, contextos só pelo `index.ts`.
- [ ] Mudança de contrato inclui schema, `openapi.yaml`, exemplo e mock, e diz se é aditiva ou se quebra.
- [ ] URL nova passa por `rotas.ts`.
- [ ] Página nova decide indexação, sitemap, H1 e metadados.
- [ ] Nenhuma contradição com um ADR vigente.
- [ ] O módulo está em `ordem-de-execucao` e na tabela de `specs/roadmap.md`.
- [ ] Os ids `T-NNxx` e `REQ-NN-xx` usam o número do módulo e não se repetem.
