---
name: sdd-prd
description: Escreve o PRD de uma feature neste repositório (contexto, histórias de usuário, requisitos funcionais RF001, critérios de aceite CA001) em specs/NN-nome/prd.md, pronto para o dev validar. Use na primeira etapa do fluxo SDD ou quando o dev pedir o PRD de uma demanda.
---

# PRD da feature

Entrada: a descrição da tarefa, como o dev a escreveu. Saída: `specs/NN-nome/prd.md`, no formato de
[template-prd.md](template-prd.md), com `Status: aguardando validação`.

O PRD diz **o quê e por quê**, na língua de quem pediu. Camadas, arquivos e componentes são assunto da
spec. O leitor é o dev, que vai aprová-lo em poucos minutos.

## Passos

1. Leia as skills `sdd-comunicacao` e `sdd-especialista-tireshop`.
2. Levante com o especialista o que já existe para essa demanda. Metade dos pedidos já está meio
   pronta, e o PRD precisa partir do comportamento atual real.
   Procure também, no código, no conteúdo e nos docs, os valores, prazos e promessas que a demanda cita.
   Se o site já diz outra coisa, é uma Dúvida para o gate, com o arquivo e a linha.
3. Liste cada pedido da descrição original, inclusive os ditos de passagem e os que estão em anexos.
   Ao final, cada um deles está em um RF ou em "Fora do escopo". Nenhum some.
4. Escreva o PRD pelo template.
5. Devolva o caminho do arquivo. Não aprove o próprio PRD e não comece a spec: o gate é do orquestrador.

## Regras

- **Contexto** descreve a situação de hoje, o problema e quem pediu.
- **Histórias** `HU001`: "Como <quem>, quero <o quê>, para <por quê>".
- **Requisitos funcionais** `RF001`, `RF002`…: uma capacidade por linha, afirmativa e verificável. Se
  tem "e" ligando duas coisas que podem falhar separadas, são dois RF. Cada RF cita a HU de origem.
- **Requisitos não funcionais** `RNF001`: só os específicos da feature. Os do projeto (SSR, axe, 44 px,
  marca) já valem e não se repetem.
- **Critérios de aceite** `CA001`: Dado / Quando / Então, com resultado observável. Todo RF tem pelo
  menos um CA, e inclua os de vazio e de erro quando houver tela ou API. "Funciona corretamente" não é CA.
- **Não invente requisito.** O que você acha que seria bom ter vai em "Sugestões, fora deste PRD".
- **Dúvida** que mudaria um RF ou um CA vai em "Dúvidas", com a premissa que você adotaria. O dev
  responde no gate. Dúvida de detalhe você decide e registra em "Premissas".
- Numeração com três dígitos, sem reaproveitar número se um item sair numa revisão.

## Revisão pedida no gate

Altere só o que o dev pediu e o que decorre disso. No fim do arquivo, em "Revisões", uma linha com a
data e o que mudou.
