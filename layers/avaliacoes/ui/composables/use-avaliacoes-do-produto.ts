import { computed, shallowRef, type ComputedRef, type Ref } from 'vue'
import type { ErroDeValidacao } from '#layers/shared'
import type { Avaliacao } from '../../domain/avaliacao'
import { restantes as restantesDe, temMais } from '../../domain/fatia-de-avaliacoes'
import type { ErroDeAvaliacoes } from '../../domain/portas'
import type { ResumoAvaliacoes } from '../../domain/resumo-avaliacoes'
import { useAvaliacoes } from './use-avaliacoes'

// T-0710 · REQ-07-05, REQ-07-07, REQ-07-10 (ADR 0007): a seção de avaliações do produto. O resumo
// e a página 1 vêm em chamadas próprias, só no navegador (`server: false`) e sem segurar a página
// (`lazy`): o HTML do servidor sai com o produto, sem esperar por elas. As chaves levam o código
// do produto. O "Ver mais" acumula as páginas seguintes em estado local deste composable (nada
// vai para store); falha no "Ver mais" mantém o que já estava na tela.
export type EstadoDoBloco = 'carregando' | 'sucesso' | 'vazio' | 'erro'
export type ErroDaSecao = ErroDeAvaliacoes | ErroDeValidacao

export function useAvaliacoesDoProduto(produtoId: string): {
  resumo: ComputedRef<ResumoAvaliacoes | undefined>
  estado: ComputedRef<EstadoDoBloco>
  erro: ComputedRef<ErroDaSecao | undefined>
  itens: ComputedRef<readonly Avaliacao[]>
  restantes: ComputedRef<number>
  estadoDaLista: ComputedRef<EstadoDoBloco>
  erroDaLista: ComputedRef<ErroDaSecao | undefined>
  carregandoMais: Ref<boolean>
  erroAoCarregarMais: Ref<ErroDaSecao | undefined>
  verMais: () => Promise<void>
  tentarDeNovo: () => Promise<void>
} {
  const { obterResumoDoProduto, listarAvaliacoesDoProduto } = useAvaliacoes()

  const resumoAsync = useAsyncData(
    `avaliacoes:resumo:${produtoId}`,
    () => obterResumoDoProduto(produtoId),
    { server: false, lazy: true },
  )
  const primeiraAsync = useAsyncData(
    `avaliacoes:lista:${produtoId}`,
    () => listarAvaliacoesDoProduto(produtoId, 1),
    { server: false, lazy: true },
  )

  const seguintes = shallowRef<readonly Avaliacao[]>([])
  const ultimaPagina = shallowRef(1)
  const carregandoMais = shallowRef(false)
  const erroAoCarregarMais = shallowRef<ErroDaSecao | undefined>(undefined)

  const resumo = computed(() => {
    const resultado = resumoAsync.data.value
    return resultado?.ok ? resultado.valor : undefined
  })
  const erro = computed(() => {
    const resultado = resumoAsync.data.value
    return resultado && !resultado.ok ? resultado.erro : undefined
  })
  const estado = computed<EstadoDoBloco>(() => {
    if (!resumoAsync.data.value) return 'carregando'
    if (erro.value) return 'erro'
    return resumo.value?.temAvaliacoes() ? 'sucesso' : 'vazio'
  })

  const primeira = computed(() => {
    const resultado = primeiraAsync.data.value
    return resultado?.ok ? resultado.valor : undefined
  })
  const erroDaLista = computed(() => {
    const resultado = primeiraAsync.data.value
    return resultado && !resultado.ok ? resultado.erro : undefined
  })
  const itens = computed<readonly Avaliacao[]>(() => [
    ...(primeira.value?.itens ?? []),
    ...seguintes.value,
  ])
  const total = computed(() => primeira.value?.total ?? resumo.value?.total ?? 0)
  const restantes = computed(() => restantesDe(total.value, itens.value.length))
  const estadoDaLista = computed<EstadoDoBloco>(() => {
    if (!primeiraAsync.data.value) return 'carregando'
    if (erroDaLista.value) return 'erro'
    if (resumo.value && !resumo.value.temListaCompleta()) return 'vazio'
    return itens.value.length > 0 ? 'sucesso' : 'vazio'
  })

  async function verMais(): Promise<void> {
    if (carregandoMais.value || !temMais(restantes.value)) return
    carregandoMais.value = true
    erroAoCarregarMais.value = undefined
    const pagina = ultimaPagina.value + 1
    const resultado = await listarAvaliacoesDoProduto(produtoId, pagina)
    if (resultado.ok) {
      seguintes.value = [...seguintes.value, ...resultado.valor.itens]
      ultimaPagina.value = pagina
    } else {
      erroAoCarregarMais.value = resultado.erro
    }
    carregandoMais.value = false
  }

  async function tentarDeNovo(): Promise<void> {
    if (erroAoCarregarMais.value) return verMais()
    const refazer: Promise<void>[] = []
    if (erro.value) refazer.push(resumoAsync.refresh())
    if (erroDaLista.value) refazer.push(primeiraAsync.refresh())
    await Promise.all(refazer)
  }

  return {
    resumo,
    estado,
    erro,
    itens,
    restantes,
    estadoDaLista,
    erroDaLista,
    carregandoMais,
    erroAoCarregarMais,
    verMais,
    tentarDeNovo,
  }
}
