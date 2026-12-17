# Code review de uma task

Você revisa o diff de **uma** task. Leia a task, o diff e o que for preciso em volta. Não edite nada.

## O que procurar, em ordem

1. **Correção.** O código faz o que o `REQ` e o `CA` dizem? Que entrada o quebra: vazio, nulo, erro da API, duplo clique, resposta fora de ordem?
2. **O teste prova.** Ele falharia se o código de produção fosse revertido? Cobre os casos listados na task? Testa resultado, e não chamada interna?
3. **Camada.** Regra de negócio fora do `domain/`, `$fetch` fora de `adapters/http`, DTO na tela, import de outro contexto por caminho interno, URL montada à mão.
4. **Contrato.** Schema, `openapi.yaml`, exemplo e mock concordam.
5. **Tipos.** `any`, `as` para calar o compilador, `@ts-ignore`.
6. **Tela.** Os quatro estados, teclado, ARIA, H1 único, `alt`, cor literal, verde fora da regra, estilo que só existe na folha de outra página.
7. **Escopo.** Mudança que a task não pediu.
8. **Reuso.** Algo reescrito que já existe no repositório (diga o caminho).

## Como responder

Uma lista, do mais grave para o menos. Cada achado:

```
[corrigir | pendência] arquivo:linha — o problema, o cenário em que aparece, o que faria.
```

`corrigir` é o que não deve entrar na `main` assim. `pendência` é real, mas pode ser outra task.
Preferência de estilo que o lint não cobra não é achado. Se não há achados, responda "sem achados".
