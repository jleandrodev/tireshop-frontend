import { onMounted, watch } from 'vue'
import { useMedicao } from '#layers/shared'
import { itemDoProduto } from '../../application/item-medido'
import type { ProdutoResumo } from '../../domain/produto-resumo'

// T-1709 · REQ-17-03: a lista que está na tela (`view_item_list`, a cada troca dos produtos) e o
// produto escolhido nela (`select_item`), ouvido no contêiner: o card não sabe de que lista é.
export function useMedicaoDaLista(
  nome: string,
  produtos: () => readonly ProdutoResumo[],
): { aoEscolher: (evento: Event) => void } {
  const medidor = useMedicao()

  function ver(lista: readonly ProdutoResumo[]): void {
    if (lista.length === 0) return
    medidor.registrar({
      nome: 'view_item_list',
      ecommerce: { item_list_name: nome, items: lista.map((produto) => itemDoProduto(produto)) },
    })
  }

  onMounted(() => {
    ver(produtos())
    watch(produtos, ver)
  })

  return {
    aoEscolher(evento) {
      const link = (evento.target as Element | null)?.closest?.('a[href^="/p/"]')
      const id = link?.getAttribute('href')?.split('/')[2]
      const produto = produtos().find((item) => item.id === id)
      if (!produto) return
      medidor.registrar({
        nome: 'select_item',
        ecommerce: { item_list_name: nome, items: [itemDoProduto(produto)] },
      })
    },
  }
}
