import { mountSuspended } from '@nuxt/test-utils/runtime'
import { defineComponent, nextTick } from 'vue'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { erroDeRede } from '#layers/shared'
import { criarProdutoRepositoryFalso } from '../../application/__falsos__/produto-repository-falso'
import { umProdutoResumo } from '../../domain/__fabricas__/produto'
import type { ListaDeProdutos } from '../../domain/portas'
import { SIMBOLO_CATEGORIA_REPOSITORY, SIMBOLO_PRODUTO_REPOSITORY } from './use-catalogo'
import { useListagem } from './use-listagem'

// T-0315 · REQ-03-06, REQ-03-07, REQ-03-09, REQ-03-12: critério, URL e resultado em sincronia —
// nenhum dado de listagem vai para store (ADR 0007): fica no `data` do `useAsyncData` (payload
// do próprio Nuxt). `useCatalogo()` (T-0312) é injetado, mesmo padrão de `use-catalogo.spec.ts`.

function umaLista(sobrescritas: Partial<ListaDeProdutos> = {}): ListaDeProdutos {
  return {
    itens: [umProdutoResumo()],
    paginacao: { pagina: 1, porPagina: 12, total: 1, totalPaginas: 1 },
    facetas: [],
    ordenacoes: [{ valor: 'mais_vendidos', rotulo: 'Mais vendidos' }],
    ...sobrescritas,
  }
}

async function montar(opcoes: {
  rota: string
  produtoRepository: ReturnType<typeof criarProdutoRepositoryFalso>
  categoria?: string
}) {
  let retorno: ReturnType<typeof useListagem> | undefined
  const ComponenteDeProva = defineComponent({
    setup() {
      retorno = useListagem(opcoes.categoria ?? 'pneus-para-carros')
      return () => null
    },
  })
  const wrapper = await mountSuspended(ComponenteDeProva, {
    route: opcoes.rota,
    global: {
      provide: {
        [SIMBOLO_PRODUTO_REPOSITORY as unknown as string]: opcoes.produtoRepository,
        [SIMBOLO_CATEGORIA_REPOSITORY as unknown as string]: {},
      },
    },
  })
  await nextTick()
  if (!retorno) throw new Error('useListagem não rodou')
  return { wrapper, listagem: retorno }
}

// Todos os testes deste arquivo rodam no mesmo app de teste (`@nuxt/test-utils`): a chave do
// `useAsyncData` (T-0315) é derivada do critério, então duas montagens com o mesmo critério
// (ex.: sem filtro, em "/") compartilhariam o resultado cacheado sem isto — mesmo motivo do
// `clearNuxtData` em `use-navegacao.spec.ts` (T-0204).
afterEach(() => {
  clearNuxtData((chave) => chave.startsWith('listagem:'))
  vi.restoreAllMocks()
})

describe('useListagem', () => {
  test('lê o critério da query ao abrir (?aro=17&ordem=menor_preco)', async () => {
    const produtoRepository = criarProdutoRepositoryFalso()
    produtoRepository.programarSucesso(umaLista())

    const { listagem } = await montar({
      rota: '/?aro=17&ordem=menor_preco',
      produtoRepository,
    })

    expect(listagem.criterio.value.facetas.get('aro')).toEqual(new Set(['17']))
    expect(listagem.criterio.value.ordem).toBe('menor_preco')
  })

  test('alternar atualiza a query (router.replace) e refaz a busca', async () => {
    const produtoRepository = criarProdutoRepositoryFalso()
    produtoRepository.programarSucesso(umaLista())

    const { wrapper, listagem } = await montar({
      rota: '/',
      produtoRepository,
    })

    listagem.alternar('aro', '17')
    await nextTick()
    await flushPromises()

    const router = wrapper.vm.$router
    expect(router.currentRoute.value.query.aro).toBe('17')
    expect(produtoRepository.chamadas.at(-1)?.facetas.get('aro')).toEqual(new Set(['17']))
  })

  test('ordenar, irParaPagina e limpar também atualizam a query e refazem a busca', async () => {
    const produtoRepository = criarProdutoRepositoryFalso()
    produtoRepository.programarSucesso(umaLista())
    const { wrapper, listagem } = await montar({ rota: '/', produtoRepository })
    const router = wrapper.vm.$router

    listagem.ordenar('menor_preco')
    await flushPromises()
    expect(router.currentRoute.value.query.ordem).toBe('menor_preco')
    expect(produtoRepository.chamadas.at(-1)?.ordem).toBe('menor_preco')

    listagem.alternar('aro', '17')
    await flushPromises()
    listagem.irParaPagina(2)
    await flushPromises()
    expect(router.currentRoute.value.query.pagina).toBe('2')
    expect(produtoRepository.chamadas.at(-1)?.pagina).toBe(2)

    // CriterioDeListagem.limpar() (T-0304) só tira as facetas e a página — mantém a ordem.
    listagem.limpar()
    await flushPromises()
    expect(router.currentRoute.value.query.aro).toBeUndefined()
    expect(router.currentRoute.value.query.pagina).toBeUndefined()
    expect(router.currentRoute.value.query.ordem).toBe('menor_preco')
  })

  test('expõe estado sucesso quando a lista tem itens', async () => {
    const produtoRepository = criarProdutoRepositoryFalso()
    produtoRepository.programarSucesso(umaLista())

    const { listagem } = await montar({ rota: '/', produtoRepository })
    await flushPromises()

    expect(listagem.estado.value).toBe('sucesso')
    expect(listagem.lista.value?.itens).toHaveLength(1)
  })

  test('expõe estado vazio quando a lista não tem itens', async () => {
    const produtoRepository = criarProdutoRepositoryFalso()
    produtoRepository.programarSucesso(
      umaLista({ itens: [], paginacao: { pagina: 1, porPagina: 12, total: 0, totalPaginas: 0 } }),
    )

    const { listagem } = await montar({ rota: '/?cenario=vazio', produtoRepository })
    await flushPromises()

    expect(listagem.estado.value).toBe('vazio')
  })

  test('expõe estado erro quando a porta falha', async () => {
    const produtoRepository = criarProdutoRepositoryFalso()
    produtoRepository.programarFalha(erroDeRede('tempo esgotado'))

    const { listagem } = await montar({ rota: '/?cenario=erro', produtoRepository })
    await flushPromises()

    expect(listagem.estado.value).toBe('erro')
    expect(listagem.erro.value?.tipo).toBe('ErroDeRede')
  })

  test('durante a nova busca, mantém a lista anterior e marca atualizando', async () => {
    const produtoRepository = criarProdutoRepositoryFalso()
    const primeiraLista = umaLista()
    produtoRepository.programarSucesso(primeiraLista)

    const { listagem } = await montar({ rota: '/', produtoRepository })
    await flushPromises()
    expect(listagem.lista.value).toEqual(primeiraLista)
    expect(listagem.atualizando.value).toBe(false)

    let resolveSegunda: (() => void) | undefined
    const segundaLista = umaLista({
      paginacao: { pagina: 2, porPagina: 12, total: 1, totalPaginas: 1 },
    })
    produtoRepository.programarSucesso(segundaLista)
    const listarOriginal = produtoRepository.listar.bind(produtoRepository)
    const esperar = new Promise<void>((resolve) => {
      resolveSegunda = resolve
    })
    produtoRepository.listar = async (criterio) => {
      const resultado = await listarOriginal(criterio)
      await esperar
      return resultado
    }

    listagem.irParaPagina(2)
    await nextTick()

    expect(listagem.atualizando.value).toBe(true)
    expect(listagem.lista.value).toEqual(primeiraLista)

    resolveSegunda?.()
    await flushPromises()

    expect(listagem.atualizando.value).toBe(false)
    expect(listagem.lista.value).toEqual(segundaLista)
  })

  test('tentarDeNovo() refaz a última busca', async () => {
    const produtoRepository = criarProdutoRepositoryFalso()
    produtoRepository.programarFalha(erroDeRede('tempo esgotado'))

    const { listagem } = await montar({ rota: '/?cenario=tentar-de-novo', produtoRepository })
    await flushPromises()
    expect(listagem.estado.value).toBe('erro')

    produtoRepository.programarSucesso(umaLista())
    await listagem.tentarDeNovo()

    expect(listagem.estado.value).toBe('sucesso')
    expect(produtoRepository.chamadas).toHaveLength(2)
  })

  test('a chave do useAsyncData muda com o critério (sem resposta trocada entre categorias)', async () => {
    const produtoRepository = criarProdutoRepositoryFalso()
    produtoRepository.programarSucesso(umaLista())

    const { listagem: listagemA } = await montar({
      rota: '/',
      produtoRepository,
      categoria: 'pneus-para-carros',
    })
    await flushPromises()

    const produtoRepositoryB = criarProdutoRepositoryFalso()
    const listaB = umaLista({ paginacao: { pagina: 1, porPagina: 12, total: 99, totalPaginas: 9 } })
    produtoRepositoryB.programarSucesso(listaB)
    const { listagem: listagemB } = await montar({
      rota: '/',
      produtoRepository: produtoRepositoryB,
      categoria: 'carros-aro-17',
    })
    await flushPromises()

    expect(listagemA.lista.value?.paginacao.total).toBe(1)
    expect(listagemB.lista.value?.paginacao.total).toBe(99)
  })
})

async function flushPromises(): Promise<void> {
  for (let vez = 0; vez < 5; vez += 1) {
    await new Promise((resolve) => setTimeout(resolve, 0))
    await nextTick()
  }
}
