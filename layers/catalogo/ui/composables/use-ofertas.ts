import { computed, type ComputedRef } from 'vue'
import type { ErroDeCatalogo } from '../../domain/portas'
import type { ProdutoResumo } from '../../domain/produto-resumo'
import { useCatalogo } from './use-catalogo'

// T-0906 · REQ-09-04, REQ-09-16 (RNF-06): "Ofertas da semana" em chamada própria, só no navegador
// (`server: false`) e sem segurar a página (`lazy`), como os relacionados (T-0427): a Home sai do
// servidor com os 8 esqueletos no lugar, e a falha daqui mostra "Tentar de novo" só nesta seção.
export type EstadoDasOfertas = 'carregando' | 'sucesso' | 'vazio' | 'erro'

type DadosDasOfertas = { itens: readonly ProdutoResumo[]; erro: ErroDeCatalogo | null }

export function useOfertas(): {
  itens: ComputedRef<readonly ProdutoResumo[]>
  estado: ComputedRef<EstadoDasOfertas>
  erro: ComputedRef<ErroDeCatalogo | null>
  tentarDeNovo: () => Promise<void>
} {
  const { listarOfertas } = useCatalogo()

  const { data, status, refresh } = useAsyncData<DadosDasOfertas>(
    'ofertas-da-semana',
    async () => {
      const resultado = await listarOfertas()
      return resultado.ok
        ? { itens: resultado.valor, erro: null }
        : { itens: [], erro: resultado.erro }
    },
    { server: false, lazy: true },
  )

  return {
    itens: computed(() => data.value?.itens ?? []),
    erro: computed(() => data.value?.erro ?? null),
    estado: computed(() => {
      if (!data.value || status.value === 'pending') return 'carregando'
      if (data.value.erro) return 'erro'
      return data.value.itens.length === 0 ? 'vazio' : 'sucesso'
    }),
    tentarDeNovo: () => refresh(),
  }
}
