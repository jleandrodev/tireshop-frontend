import { defineStore } from 'pinia'
import { ref } from 'vue'
import { Comparacao } from '../../domain/comparacao'

// T-0810 · REQ-08-02 (ADR 0007): a escolha do Comparar é estado de cliente que atravessa páginas —
// por isso Pinia (o módulo `@pinia/nuxt` entra pela layer do carrinho). A store guarda **só os
// códigos** (texto): nada de `Comparacao` nem `Produto` aqui, porque instância de classe não
// atravessa o payload do SSR. As regras (4 no máximo, sem repetir) são do agregado `Comparacao`;
// a store só aceita uma lista já normalizada por ele. Quem fala com URL, sessão e API é o
// `useComparacao`.
export const useSelecaoComparacao = defineStore('selecao-comparacao', () => {
  const ids = ref<string[]>([])

  function definir(novos: readonly string[]): void {
    const normalizados = Comparacao.de(novos).ids
    if (normalizados.join(',') === ids.value.join(',')) return
    ids.value = [...normalizados]
  }

  return { ids, definir }
})
