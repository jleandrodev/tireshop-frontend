import { computed, type ComputedRef } from 'vue'
import type { LojaResumo } from '../../domain/loja-resumo'
import { useLojas } from './use-lojas'

// T-0911 · REQ-09-06, REQ-09-16 (RNF-06): as lojas da seção da Home, em chamada própria, só no
// navegador (`server: false`) e sem segurar a página (`lazy`) — a Home sai do servidor com os 5
// esqueletos. Falha ou hub sem lojas: a seção some (o resto da página não muda).
export type EstadoDasLojasDaHome = 'carregando' | 'sucesso' | 'vazio' | 'erro'

type DadosDasLojas = { lojas: readonly LojaResumo[]; falhou: boolean }

export function useLojasDaHome(): {
  lojas: ComputedRef<readonly LojaResumo[]>
  estado: ComputedRef<EstadoDasLojasDaHome>
} {
  const { listarLojas } = useLojas()

  const { data } = useAsyncData<DadosDasLojas>(
    'lojas-da-home',
    async () => {
      const resultado = await listarLojas()
      return resultado.ok
        ? { lojas: resultado.valor.lojas, falhou: false }
        : { lojas: [], falhou: true }
    },
    { server: false, lazy: true },
  )

  return {
    lojas: computed(() => data.value?.lojas ?? []),
    estado: computed(() => {
      if (!data.value) return 'carregando'
      if (data.value.falhou) return 'erro'
      return data.value.lojas.length === 0 ? 'vazio' : 'sucesso'
    }),
  }
}
