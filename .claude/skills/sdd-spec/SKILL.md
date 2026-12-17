---
name: sdd-spec
description: Transforma um PRD aprovado em spec técnica pronta para implementação neste repositório (spec.md com requisitos e rastreabilidade, tasks.md em ordem de TDD, módulo registrado no roadmap). Use depois do gate do PRD no fluxo SDD, ou para corrigir uma spec reprovada pelo validador.
---

# Spec

Entrada: `specs/NN-nome/prd.md` com `Status: aprovado em …`. Se o status for outro, pare: não se
escreve spec de PRD não aprovado.

Saída, na mesma pasta: `spec.md` pelo [template-spec.md](template-spec.md) e `tasks.md` pelo
[template-tasks.md](template-tasks.md), mais o módulo em `specs/roadmap.md`.

## Passos

1. Leia as skills `sdd-comunicacao` e `sdd-especialista-tireshop`, o PRD inteiro e
   `docs/architecture.md`.
2. **Abra o código que a feature vai tocar.** Spec escrita de memória cita arquivo que não existe.
   Todo caminho em "Arquivos" é um arquivo que existe ou um caminho novo coerente com os vizinhos.
3. Escreva os requisitos `REQ-NN-xx` e os critérios `CA-NN-xx`.
4. Preencha a matriz de rastreabilidade: cada `RF` e cada `CA` do PRD, até o teste que o prova.
5. Corte as tasks.
6. Acrescente `NN` ao fim do comentário `ordem-de-execucao` de `specs/roadmap.md` e a linha do módulo
   na tabela do roadmap, atualizando a linha **Total** dela.
7. Devolva os caminhos. Não valide a própria spec; isso é do `sdd-validador-spec`.

## Como cortar as tasks

- Uma razão para existir e **uma camada**: `domínio`, `aplicação`, `adaptador`, `mock`, `ui`, `e2e` ou `infra`.
- De dentro para fora, nessa ordem. Nenhuma task depende de uma posterior.
- **Cada task começa por um teste que pode falhar hoje.** Se você não consegue dizer qual asserção
  falha antes do código, a task está mal cortada.
- Os casos em "Teste primeiro" são frases com entrada e resultado: `"recusa aro vazio"`, e não `"testa a validação"`.
- Task pequena: cabe em um commit revisável em poucos minutos.
- A última task é o e2e que percorre os critérios de aceite de ponta a ponta, em 1440 e 390 px, se houver tela.

## Formato que o CI confere

`tests/infra/specs.spec.ts` lê estes arquivos. Fora do formato, o PR não passa:

- Título: `### [ ] T-NNxx · <comportamento>`, com o `NN` do módulo. Ao fechar, ganha ` · AAAA-MM-DD`.
- Campos em toda task: `Requisito`, `Camada`, `Teste primeiro`, `Pronto quando`, `Arquivos`.
- `Teste primeiro` traz o caminho do arquivo de teste entre crases, na mesma linha.
- Todo `REQ` citado existe na tabela da spec, e todo `REQ` da tabela tem ao menos uma task.
- `Depende de` só cita tasks que existem e vêm antes.
- Itens de "Pendências" começam com `[task T-xxxx]`, `[cliente Dn]` ou `[encerrada: motivo]`.

## Escopo

A spec cobre o PRD aprovado: nem menos, nem mais. Melhoria que você notou no caminho vai em
"Fora do escopo". Se para atender um RF é preciso algo que contraria o PRD, um ADR, uma regra de
`docs/architecture.md` ou quebra o contrato atual, pare e devolva a questão ao orquestrador.

## Correção após reprovação

Trate cada achado de `validacao.md`. Não apague um RF ou CA da matriz para o achado sumir.
