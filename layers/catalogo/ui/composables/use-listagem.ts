import { computed, ref, type ComputedRef, type Ref } from 'vue'
import { CriterioDeListagem, type Ordenacao } from '../../domain/criterio-de-listagem'
import type { ErroDeCatalogo, ListaDeProdutos } from '../../domain/portas'
import { useCatalogo } from './use-catalogo'

// T-0315 · REQ-03-06, REQ-03-07, REQ-03-09, REQ-03-12 (ADR 0007): o critério (T-0304) é o que
// está na URL — ao abrir, lê de `route.query`; toda mudança (`alternar`/`ordenar`/
// `irParaPagina`/`limpar`) escreve de volta com `router.replace` e refaz a busca. A lista nunca
// vai para store: fica só no `data` do `useAsyncData` (payload do próprio Nuxt).

export type EstadoDaListagem = 'carregando' | 'sucesso' | 'vazio' | 'erro'

type RouteQueryValue = string | null
type RouteQuery = Record<string, RouteQueryValue | RouteQueryValue[]>

function paraURLSearchParams(query: RouteQuery): URLSearchParams {
  const params = new URLSearchParams()
  for (const [chave, valor] of Object.entries(query)) {
    for (const item of Array.isArray(valor) ? valor : [valor]) {
      if (item !== null && item !== undefined) params.append(chave, item)
    }
  }
  return params
}

function paraRouteQuery(params: URLSearchParams): Record<string, string | string[]> {
  const query: Record<string, string | string[]> = {}
  for (const chave of new Set(params.keys())) {
    const valores = params.getAll(chave)
    query[chave] = valores.length > 1 ? valores : valores[0]!
  }
  return query
}

type DadosDaListagem = { lista: ListaDeProdutos | null; erro: ErroDeCatalogo | null }

export function useListagem(categoria: string): {
  criterio: ComputedRef<CriterioDeListagem>
  lista: ComputedRef<ListaDeProdutos | null>
  erro: ComputedRef<ErroDeCatalogo | null>
  estado: ComputedRef<EstadoDaListagem>
  atualizando: ComputedRef<boolean>
  alternar: (chave: string, valor: string) => void
  ordenar: (ordem: Ordenacao) => void
  irParaPagina: (pagina: number) => void
  limpar: () => void
  tentarDeNovo: () => Promise<void>
} {
  const route = useRoute()
  const router = useRouter()
  const { listarProdutos } = useCatalogo()

  const criterio: Ref<CriterioDeListagem> = ref(
    CriterioDeListagem.deQuery(paraURLSearchParams(route.query as RouteQuery), categoria),
  )

  const chave = computed(() => `listagem:${categoria}:${criterio.value.paraQuery().toString()}`)

  const { data, status, refresh } = useAsyncData<DadosDaListagem>(chave, async () => {
    const resultado = await listarProdutos(criterio.value)
    return resultado.ok
      ? { lista: resultado.valor, erro: null }
      : { lista: null, erro: resultado.erro }
  })

  function aplicar(novo: CriterioDeListagem): void {
    criterio.value = novo
    void router.replace({ query: paraRouteQuery(novo.paraQuery()) })
  }

  return {
    criterio: computed(() => criterio.value),
    lista: computed(() => data.value?.lista ?? null),
    erro: computed(() => data.value?.erro ?? null),
    estado: computed(() => {
      if (status.value === 'pending' && !data.value) return 'carregando'
      if (data.value?.erro) return 'erro'
      if (!data.value?.lista) return 'carregando'
      return data.value.lista.itens.length === 0 ? 'vazio' : 'sucesso'
    }),
    atualizando: computed(() => status.value === 'pending' && data.value !== null),
    alternar: (chaveFaceta, valor) => aplicar(criterio.value.alternar(chaveFaceta, valor)),
    ordenar: (ordem) => aplicar(criterio.value.comOrdem(ordem)),
    irParaPagina: (pagina) => aplicar(criterio.value.irParaPagina(pagina)),
    limpar: () => aplicar(criterio.value.limpar()),
    tentarDeNovo: () => refresh(),
  }
}
