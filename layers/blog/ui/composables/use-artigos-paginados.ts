import { computed, type ComputedRef } from 'vue'
import type { ErroDeValidacao } from '#layers/shared'
import { buscaDaConsulta, paginaDaConsulta } from '../../application/ler-o-blog'
import type { PaginaDeArtigos } from '../../domain/artigo'
import type { ErroDoBlog } from '../../domain/portas'
import { useBlog } from './use-blog'

// T-1619 · REQ-16-01, REQ-16-02, REQ-16-04 (ADR 0007): a lista paginada da home, da categoria e do
// autor. A página vem de `?pagina=` (link de verdade, no HTML do servidor).
// T-2002 · REQ-20-02: na home, `?busca=` também vem da URL; os links de página saem de `rotas.*`,
// pela função `href` que a página passa (nenhuma URL montada aqui).
export type EstadoDaLista = 'carregando' | 'sucesso' | 'vazio' | 'erro'

type Dados = { lista: PaginaDeArtigos | null; erro: ErroDoBlog | ErroDeValidacao | null }

export type OpcoesDaLista = {
  readonly categoria?: string
  readonly autor?: string
  /** Lê `?busca=` da URL (só a home do blog busca). */
  readonly comBusca?: boolean
  /** O link de cada página, de `rotas.blog*`. */
  readonly href: (pagina: number, busca: string | undefined) => string
}

export function useArtigosPaginados(opcoes: OpcoesDaLista): {
  pagina: ComputedRef<number>
  busca: ComputedRef<string | undefined>
  lista: ComputedRef<PaginaDeArtigos | null>
  erro: ComputedRef<ErroDoBlog | ErroDeValidacao | null>
  estado: ComputedRef<EstadoDaLista>
  hrefDaPagina: (numero: number) => string
  irParaPagina: (numero: number) => void
  tentarDeNovo: () => void
  pronto: Promise<void>
} {
  const route = useRoute()
  const router = useRouter()
  const { listarArtigos } = useBlog()
  // O caminho de quem chamou: ao sair da página, a consulta da próxima não dispara busca aqui.
  const caminho = route.path
  const lerBusca = (valor: unknown) => (opcoes.comBusca ? buscaDaConsulta(valor) : undefined)
  const pagina = ref(paginaDaConsulta(route.query.pagina))
  const busca = ref(lerBusca(route.query.busca))
  watch(
    () => [route.query.pagina, route.query.busca],
    ([valorDaPagina, valorDaBusca]) => {
      if (route.path !== caminho) return
      pagina.value = paginaDaConsulta(valorDaPagina)
      busca.value = lerBusca(valorDaBusca)
    },
  )

  const requisicao = useAsyncData<Dados>(
    () =>
      `blog:artigos:${opcoes.categoria ?? ''}:${opcoes.autor ?? ''}:${busca.value ?? ''}:${pagina.value}`,
    async () => {
      const resultado = await listarArtigos({
        ...(opcoes.categoria ? { categoria: opcoes.categoria } : {}),
        ...(opcoes.autor ? { autor: opcoes.autor } : {}),
        ...(busca.value ? { busca: busca.value } : {}),
        pagina: pagina.value,
      })
      return resultado.ok
        ? { lista: resultado.valor, erro: null }
        : { lista: null, erro: resultado.erro }
    },
  )

  const lista = computed(() => requisicao.data.value?.lista ?? null)
  const erro = computed(() => requisicao.data.value?.erro ?? null)

  const hrefDaPagina = (numero: number) => opcoes.href(numero, busca.value)

  return {
    pagina: computed(() => pagina.value),
    busca: computed(() => busca.value),
    lista,
    erro,
    estado: computed(() => {
      if (requisicao.pending.value) return 'carregando'
      if (erro.value) return 'erro'
      return lista.value?.itens.length ? 'sucesso' : 'vazio'
    }),
    hrefDaPagina,
    irParaPagina: (numero) => void router.push(hrefDaPagina(numero)),
    tentarDeNovo: () => void requisicao.refresh(),
    pronto: requisicao.then(() => undefined),
  }
}
