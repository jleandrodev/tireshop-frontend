---
name: sdd-comunicacao
description: Padrão de comunicação dos artefatos do fluxo SDD deste repositório (PRD, spec, tasks, validação, mensagem do gate, relato de task, commits, PR e relatório final). Use antes de escrever qualquer artefato ou mensagem do fluxo SDD.
---

# Comunicação dos artefatos

Os modelos preenchidos estão em [modelos.md](modelos.md). Abra o do artefato que você vai escrever.

## Idioma

- Português: PRD, spec, tasks, validação, código de domínio, nomes de teste, documentação e conversa com o dev.
- Inglês: mensagens de commit, nome de branch depois do prefixo e título de PR.
- Termos do negócio como estão no código e em `docs/domain/`: `Produto`, `Medida`, `Loja`. Termos de padrão em inglês: `Repository`, `UseCase`, `Schema`.

## Escrita

- A conclusão primeiro. Quem lê só a primeira linha sabe o resultado.
- Frases afirmativas e verificáveis. "O filtro volta para a página 1", e não "o filtro deve se comportar adequadamente".
- Números e nomes em vez de adjetivos: "até 8 cards", "3 de 5 tasks".
- Uma coisa, um nome, do PRD ao commit. Se o PRD diz "cupom", a spec não diz "voucher".
- Sem id solto para quem não tem o arquivo aberto: na conversa, "o critério do cupom vencido (CA003)" e não "o CA003".
- O que não foi feito ou não foi verificado é dito, com o motivo. "Deveria funcionar" não é resultado.

## Identificadores

| Artefato | Formato | Onde nasce |
|---|---|---|
| História de usuário | `HU001` | PRD |
| Requisito funcional | `RF001` | PRD |
| Requisito não funcional | `RNF001` | PRD |
| Critério de aceite do PRD | `CA001` | PRD |
| Requisito da spec | `REQ-NN-01` | spec, ligado a um `RF` |
| Critério de aceite da spec | `CA-NN-01` | spec, ligado a um `CA` |
| Task | `T-NN01` | tasks |

`NN` é o número do módulo em `specs/`.

## Git

- Branch: `feat/mNN-nome` ou `fix/mNN-nome`, uma por feature.
- Commit por task: `feat(T-2201): validate the coupon code on creation`. Conventional Commits, imperativo, minúscula, sem ponto final.
- Tipos: `feat`, `fix`, `test`, `refactor`, `docs`, `ci`, `build`, `perf`, `chore`.
- Título do PR: `feat(<contexto>): <o que a feature entrega>`. É a mensagem do squash e o CI confere o formato.
