import { computed, type ComputedRef } from 'vue'
import type { PaginaInicial } from '../../domain/pagina-inicial'
import { useConteudo } from './use-conteudo'

// T-0906 · REQ-09-16, REQ-09-17 (ADR 0007): os blocos editoriais da Home, buscados no servidor —
// o H1 (texto de apoio), os banners e os metadados precisam estar no HTML do servidor. Fica no
// payload do `useAsyncData` (nunca em store). Os blocos de outros contextos (ofertas, lojas,
// avaliações) têm as próprias buscas: a falha deles não muda este `estado`.
export type EstadoDaPaginaInicial = 'sucesso' | 'erro'

type DadosDaPaginaInicial = { pagina: PaginaInicial | null }

export function usePaginaInicial(): {
  pagina: ComputedRef<PaginaInicial | null>
  estado: ComputedRef<EstadoDaPaginaInicial>
  pronto: Promise<void>
} {
  const { obterPaginaInicial } = useConteudo()

  const busca = useAsyncData<DadosDaPaginaInicial>('pagina-inicial', async () => {
    const resultado = await obterPaginaInicial()
    return { pagina: resultado.ok ? resultado.valor : null }
  })

  return {
    pagina: computed(() => busca.data.value?.pagina ?? null),
    estado: computed(() => (busca.data.value?.pagina ? 'sucesso' : 'erro')),
    pronto: busca.then(() => undefined),
  }
}
