import { computed, type ComputedRef } from 'vue'
import type { ErroDeValidacao } from '#layers/shared'
import { paginaDaConsulta } from '../../application/ler-o-blog'
import type { PaginaDeArtigos } from '../../domain/artigo'
import type { ErroDoBlog } from '../../domain/portas'
import { useBlog } from './use-blog'

// T-1619 · REQ-16-01, REQ-16-02, REQ-16-04 (ADR 0007): a lista paginada da home, da categoria e do
// autor. A página vem de `?pagina=` (link de verdade, no HTML do servidor).
export type EstadoDaLista = 'carregando' | 'sucesso' | 'vazio' | 'erro'

type Dados = { lista: PaginaDeArtigos | null; erro: ErroDoBlog | ErroDeValidacao | null }

export function useArtigosPaginados(filtro: { categoria?: string; autor?: string } = {}): {
  pagina: ComputedRef<number>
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
  const pagina = ref(paginaDaConsulta(route.query.pagina))
  watch(
    () => route.query.pagina,
    (valor) => {
      if (route.path === caminho) pagina.value = paginaDaConsulta(valor)
    },
  )

  const busca = useAsyncData<Dados>(
    () => `blog:artigos:${filtro.categoria ?? ''}:${filtro.autor ?? ''}:${pagina.value}`,
    async () => {
      const resultado = await listarArtigos({ ...filtro, pagina: pagina.value })
      return resultado.ok
        ? { lista: resultado.valor, erro: null }
        : { lista: null, erro: resultado.erro }
    },
  )

  const lista = computed(() => busca.data.value?.lista ?? null)
  const erro = computed(() => busca.data.value?.erro ?? null)

  const hrefDaPagina = (numero: number) => (numero > 1 ? `${caminho}?pagina=${numero}` : caminho)

  return {
    pagina: computed(() => pagina.value),
    lista,
    erro,
    estado: computed(() => {
      if (busca.pending.value) return 'carregando'
      if (erro.value) return 'erro'
      return lista.value?.itens.length ? 'sucesso' : 'vazio'
    }),
    hrefDaPagina,
    irParaPagina: (numero) => void router.push(hrefDaPagina(numero)),
    tentarDeNovo: () => void busca.refresh(),
    pronto: busca.then(() => undefined),
  }
}
