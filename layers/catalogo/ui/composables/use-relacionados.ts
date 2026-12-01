import { computed, type ComputedRef } from 'vue'
import type { ProdutoResumo } from '../../domain/produto-resumo'
import { useCatalogo } from './use-catalogo'

// T-0427 · REQ-04-17 (RNF-06): "Veja também" em chamada própria, só no navegador (`server:
// false`) e sem segurar a página (`lazy`): o HTML do servidor sai com o produto, sem esperar os
// relacionados. Falha ou lista vazia escondem a seção (estado `erro`/`vazio`) — a página não cai.
export type EstadoDosRelacionados = 'carregando' | 'sucesso' | 'vazio' | 'erro'

type DadosDosRelacionados = { produtos: readonly ProdutoResumo[]; falhou: boolean }

export function useRelacionados(id: string): {
  produtos: ComputedRef<readonly ProdutoResumo[]>
  estado: ComputedRef<EstadoDosRelacionados>
} {
  const { listarRelacionados } = useCatalogo()

  const { data } = useAsyncData<DadosDosRelacionados>(
    `relacionados:${id}`,
    async () => {
      const resultado = await listarRelacionados(id)
      return resultado.ok
        ? { produtos: resultado.valor, falhou: false }
        : { produtos: [], falhou: true }
    },
    { server: false, lazy: true },
  )

  return {
    produtos: computed(() => data.value?.produtos ?? []),
    estado: computed(() => {
      if (!data.value) return 'carregando'
      if (data.value.falhou) return 'erro'
      return data.value.produtos.length === 0 ? 'vazio' : 'sucesso'
    }),
  }
}
