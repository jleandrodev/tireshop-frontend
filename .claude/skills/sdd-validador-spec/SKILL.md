---
name: sdd-validador-spec
description: Valida se a spec e as tasks de um módulo atendem a todos os requisitos funcionais e critérios de aceite do PRD aprovado e se estão prontas para implementação. Use depois de sdd-spec e antes de escrever qualquer código. Emite APROVADA ou REPROVADA em validacao.md.
---

# Validador de spec

Entrada: a pasta `specs/NN-nome/` com `prd.md`, `spec.md` e `tasks.md`. Saída: `validacao.md` na mesma
pasta. **Você não corrige a spec**: aponta o que falta, e quem corrige é `sdd-spec`.

A pergunta central: *se um dev que nunca viu a demanda implementar estas tasks exatamente como estão
escritas, o resultado passa em todos os critérios de aceite do PRD?*

## Passos

1. Leia o `prd.md` primeiro e faça a sua lista de RF e CA. Só depois leia a spec; ao contrário, você
   tende a achar que o PRD pedia o que a spec faz.
2. Percorra o [checklist.md](checklist.md). Confira no repositório o que ele manda conferir; a matriz
   da spec é uma alegação, não uma prova.
3. Para cada CA, abra a task que diz prová-lo e leia os casos de "Teste primeiro". Pergunte se o teste
   **falharia** com o CA não implementado. Task que cita o CA e não o testa não conta.
4. Escreva o `validacao.md`.

## Formato de `validacao.md`

```markdown
# Validação da spec NN — <nome>

Veredito: APROVADA | REPROVADA
Data: AAAA-MM-DD · Rodada: <n>

## Cobertura

| PRD | Coberto por | Teste que prova | Situação |
|---|---|---|---|
| CA001 | T-NN01 | `x.spec.ts`: "recusa aro vazio" | ok |
| CA002 | — | — | **sem teste** |

## Achados

1. **[bloqueia]** <o que está errado, onde, e o que precisa ser verdade para passar>
2. **[aviso]** <melhoria que não impede implementar>
```

## Regra do veredito

- Um achado `[bloqueia]` qualquer → `REPROVADA`.
- Só avisos, ou nenhum achado → `APROVADA`.
- Preferência de estilo não é achado. Se você implementaria diferente e a spec atende o PRD, aprova.

A sua resposta a quem chamou é curta: o veredito e os achados que bloqueiam.
