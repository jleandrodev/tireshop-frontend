import { computed, type ComputedRef } from 'vue'
import type { ErroDeLojas } from '../../domain/erros'
import type { HubDeLojas } from '../../domain/hub-de-lojas'
import type { LojaResumo } from '../../domain/loja-resumo'
import { reaproveitarDaPagina } from './reaproveitar-da-pagina'
import { useLojas } from './use-lojas'

// T-1214/T-1215 · REQ-12-01, REQ-12-26, REQ-12-27: `GET /lojas` uma vez por página, com a chave
// fixa `lojas`, no servidor (os links das lojas vão no HTML). Quem usa: o layout do e-commerce (o
// mega menu "Lojas Físicas"), o hub `/lojas` e o Sobre nós (os cartões). O layout busca primeiro
// e a página, que só monta depois que a busca do layout termina (o SSR do Vue espera o
// `onServerPrefetch` do pai antes de montar os filhos), reaproveita o resultado guardado no
// payload em vez de chamar a porta de novo (`reaproveitarDaPagina`). "Tentar de novo"
// (`recarregar`) sempre busca de verdade.
export type DadosDasLojasDoSite = { hub: HubDeLojas | null; erro: ErroDeLojas | null }

export function useLojasDoSite(): {
  hub: ComputedRef<HubDeLojas | null>
  lojas: ComputedRef<readonly LojaResumo[]>
  erro: ComputedRef<ErroDeLojas | null>
  carregando: ComputedRef<boolean>
  recarregar: () => Promise<void>
  pronto: Promise<unknown>
} {
  const { listarLojas } = useLojas()

  const busca = useAsyncData<DadosDasLojasDoSite>(
    'lojas',
    async () => {
      const resultado = await listarLojas()
      return resultado.ok
        ? { hub: resultado.valor, erro: null }
        : { hub: null, erro: resultado.erro }
    },
    { dedupe: 'defer', getCachedData: reaproveitarDaPagina },
  )

  return {
    hub: computed(() => busca.data.value?.hub ?? null),
    lojas: computed(() => busca.data.value?.hub?.lojas ?? []),
    erro: computed(() => busca.data.value?.erro ?? null),
    carregando: computed(() => busca.status.value === 'pending' && !busca.data.value),
    recarregar: () => busca.refresh(),
    pronto: busca,
  }
}
