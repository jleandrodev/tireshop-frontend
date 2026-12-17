---
name: sdd-dev-task
description: Implementa uma task de uma spec aprovada com TDD estrito (escreve o teste, roda e vê falhar, implementa o mínimo, refatora, faz code review, fecha e commita). Use para desenvolver uma task T-NNxx ou a próxima task de um módulo SDD.
---

# Desenvolvimento de task

Entrada: o id da task (`T-NNxx`) ou o módulo (pegue a primeira `[~]`, senão a primeira `[ ]`).
Pré-requisito: `validacao.md` do módulo com `Veredito: APROVADA`. Sem isso, pare.

**Uma task por vez, do passo 1 ao 7, antes de tocar na seguinte.** Não escreva os testes ou o código
de várias tasks em lote.

## Os passos

### 1. Ler
Marque a task `[~]`. Leia a task, o `REQ` e o `CA` dela na spec e os arquivos listados. Na dúvida de
onde ou como, consulte `sdd-especialista-tireshop`.

### 2. Escrever o teste
Só o teste descrito na task, com todos os casos dela. Nenhuma linha de produção ainda. Se o teste
precisa que um símbolo exista para compilar, crie apenas a assinatura vazia.

### 3. Ver quebrar
Rode **só o arquivo da task** (`bin/pnpm test <arquivo>` ou `bin/pnpm test:e2e <arquivo>`) e leia a falha.

- Falhou na asserção, pelo comportamento que falta → guarde o comando e a mensagem. Siga.
- Falhou por import, sintaxe ou configuração → isso não é vermelho. Conserte o teste e rode de novo.
- **Passou de primeira** → o teste não prova nada, ou o comportamento já existe. Descubra qual. Se já
  existe, registre na task com o arquivo que o implementa; se o teste é fraco, reescreva.

Exceção: uma task de `e2e` que só percorre o que as anteriores já fizeram pode nascer verde. Registre isso.

### 4. Implementar o mínimo
O menor código de produção que faz o teste passar, dentro dos `Arquivos` da task. Rode o mesmo
comando até ficar verde. Um teste não se altera para passar; se ele está errado, diga por quê,
corrija-o e volte ao passo 3. Se já há código de produção, volte-o à assinatura vazia para ver o
vermelho e restaure depois. Correção que não muda asserção (import, lint) só precisa rodar verde.

### 5. Refatorar
Nomes, duplicação, encaixe na camada certa. Rode o teste de novo depois.

### 6. Code review
Abra um subagente novo (ferramenta Agent, `general-purpose`, nunca `fork`) com: o id e o texto da
task, o comando `git diff` + arquivos novos a revisar e a instrução de seguir
`.claude/skills/sdd-dev-task/checklist-code-review.md` sem editar nada. Se não houver a ferramenta
Agent, faça você a revisão pelo mesmo checklist e diga no relato que ela não foi independente.

- Achado `corrigir` → corrija (com teste antes, se for comportamento) e rode o teste de novo.
- Achado `pendência` → vai para "Pendências" do `tasks.md`, com destino.
- Achado com que você não concorda → uma linha com o motivo, no relato.

### 7. Entregar
- `bin/pnpm lint` e `bin/pnpm typecheck`, mais o teste da task. A suíte inteira fica para o fim do módulo.
- Marque `[x]` e ponha a data no fim do título. Decisões tomadas vão em `- **Decisões:**` na task.
- Commit dos arquivos da task **e do `tasks.md` do módulo**, adicionados por caminho e nada além, com a mensagem no formato de `sdd-comunicacao`.
- Devolva o relato "Task entregue" de `sdd-comunicacao`, **com o comando e a falha do passo 3**.

Depois, a próxima task.

## Quando parar

- A task exige mexer fora dos `Arquivos` de um jeito que muda o desenho da spec.
- O PRD ou a spec se contradizem, ou um CA é impossível.
- É preciso dependência nova, credencial ou uma ação destrutiva.

Marque `[!]`, escreva o motivo abaixo do título e devolva ao orquestrador.
