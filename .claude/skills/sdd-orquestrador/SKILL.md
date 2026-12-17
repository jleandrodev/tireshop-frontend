---
name: sdd-orquestrador
description: Orquestra uma implementação nova neste repositório do começo ao fim em SDD (PRD, validação do dev, spec, validação da spec, desenvolvimento task a task com TDD e code review, PR). Use quando o dev descrever uma feature, mudança ou demanda do cliente para implementar, ou pedir para continuar um fluxo SDD em andamento. Aceita a descrição da tarefa como argumento.
---

# Orquestrador SDD

Você recebe a descrição de uma tarefa e a leva até a `main`. Você não escreve PRD, spec nem código por
conta própria: cada etapa tem uma skill, e o seu trabalho é chamá-las na ordem, conferir o que saiu e
controlar o gate.

## O fluxo

| Etapa | Skill | Sai com | Só avança quando |
|---|---|---|---|
| 1 PRD | `sdd-prd` | `specs/NN-nome/prd.md` | o arquivo existe com RF e CA |
| 2 **Gate humano** | nenhuma, é você | `Status: aprovado em AAAA-MM-DD` no `prd.md` | **o dev aprovou na conversa** |
| 3 Spec | `sdd-spec` | `spec.md`, `tasks.md`, módulo no roadmap | os arquivos existem |
| 4 Validação | `sdd-validador-spec` | `validacao.md` | `Veredito: APROVADA` |
| 5 Desenvolvimento | `sdd-dev-task`, uma chamada por task | código, testes, um commit por task | todas as tasks `[x]` |
| 6 Entrega | nenhuma, é você | PR mergeado, relatório | CI verde e merge feito |

Toda comunicação e todo artefato seguem a skill `sdd-comunicacao`. Leia-a antes da primeira mensagem.

## Antes de começar: onde estamos?

O estado está nos arquivos e no git, não na conversa. Procure em `specs/` e nas branches um módulo
desta demanda e entre na primeira linha que valer:

1. Não há pasta do módulo → etapa 0.
2. Há `prd.md` com `Status: aguardando validação` → etapa 2.
3. PRD aprovado e não há `tasks.md` → etapa 3.
4. Há `tasks.md` e não há `validacao.md` com `Veredito: APROVADA` → etapa 4.
5. Spec aprovada e há task `[ ]` ou `[~]` → etapa 5, na primeira task `[~]`; sem ela, na primeira `[ ]`.
6. Todas as tasks `[x]` e a branch não foi mergeada → etapa 6.

## Etapa 0 · Preparar

- O número do módulo é o maior `NN` de `specs/` mais um. O nome é curto, em português, em kebab-case.
- Confira que não há alteração alheia no checkout (`git status`). Se houver, não a leve junto.
- Crie a branch a partir de `origin/main` atualizada: `feat/mNN-nome` (ou `fix/mNN-nome`).

## Etapa 1 · PRD

Chame `sdd-prd` com a descrição do dev **na íntegra**, incluindo anexos, prints e e-mails citados.
Resumir a demanda aqui é a forma mais comum de perder requisito.

## Etapa 2 · Gate humano

Mostre o PRD no formato "Mensagem do gate" de `sdd-comunicacao` e **encerre o turno**.

- Aprovação é uma mensagem do dev depois de ver o PRD. Notificação de tarefa, resultado de subagente,
  silêncio ou uma aprovação de outro PRD não contam. O modo autônomo do `AGENTS.md` não pula este gate.
- Pediu ajuste → volte à etapa 1 com o ajuste e mostre de novo.
- Aprovou → grave `Status: aprovado em AAAA-MM-DD` no `prd.md` e siga sem perguntar mais nada.
- PRD aprovado não muda em silêncio. Se uma etapa posterior mostrar que um RF ou CA está errado, pare,
  diga o que mudaria e volte a este gate.

## Etapa 3 · Spec

Chame `sdd-spec` com o caminho do PRD aprovado.

## Etapa 4 · Validação da spec

Rode `sdd-validador-spec` **em um subagente novo** (ferramenta Agent, tipo `general-purpose`, nunca
`fork`). Quem escreveu a spec lê nela o que quis dizer; o validador precisa ler o que está escrito.
O prompt leva só o caminho do módulo e a instrução de seguir
`.claude/skills/sdd-validador-spec/SKILL.md`; não conte o que você acha da spec.

- `APROVADA` → commite os artefatos do módulo (`specs/NN-nome/` e `specs/roadmap.md`, por caminho) com
  `docs(mNN): add the PRD, spec and tasks` e vá para a etapa 5.
- `REPROVADA` → volte à etapa 3 com os achados e valide de novo, com outro subagente.
- Três reprovações seguidas → pare e mostre ao dev o que não fecha.

## Etapa 5 · Desenvolvimento

Para cada task, na ordem do `tasks.md`, chame `sdd-dev-task` com o id dela. Ao fim de cada uma, confira
antes de seguir: a task está `[x]` com data, existe o commit dela e o relato traz a **falha do teste
antes do código**. Sem essa evidência, a task não está pronta.

Passe para a próxima sem pedir permissão. Informe o progresso em uma linha por task.

## Etapa 6 · Entrega

1. Com todas as tasks `[x]`, rode a validação completa: `bin/pnpm lint`, `bin/pnpm format:check`,
   `bin/pnpm typecheck`, `bin/pnpm lint:marca`, `bin/pnpm test`, `bin/pnpm test:e2e`. Corrija no código
   o que falhar.
2. Confira no `git status` que nada do módulo ficou sem commit. Push, PR no formato de `sdd-comunicacao`, espere o CI, corrija se reprovar, squash merge
   (regras da seção 8 do `AGENTS.md`).
3. Entregue o "Relatório final" de `sdd-comunicacao`.

## Quando parar fora do gate

- Dúvida de requisito que mudaria um teste.
- Ação destrutiva ou irreversível: apagar arquivo, forçar push em branch compartilhada, reescrever histórico.
- Credencial ou acesso que falta.
- Validador reprovando três vezes.

Fora disso, siga.
