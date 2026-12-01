import { mountSuspended } from '@nuxt/test-utils/runtime'
import { defineComponent } from 'vue'
import { describe, expect, test } from 'vitest'
import { erroDeRede, falha, ok, Slug } from '#layers/shared'
import { criarProdutoRepositoryFalso } from '../../application/__falsos__/produto-repository-falso'
import { CriterioDeListagem } from '../../domain/criterio-de-listagem'
import { umProduto, umProdutoResumo } from '../../domain/__fabricas__/produto'
import type { Categoria } from '../../domain/categoria'
import type { CategoriaRepository } from '../../domain/portas'
import {
  SIMBOLO_CATEGORIA_REPOSITORY,
  SIMBOLO_PRODUTO_REPOSITORY,
  useCatalogo,
} from './use-catalogo'

// T-0312 · REQ-03-07 (ADR 0002, ADR 0007): `ProdutoRepository`/`CategoriaRepository` nascem num
// lugar só (app/plugins/10.catalogo.ts) e chegam por injeção — nunca por
// `criarHttpProdutoRepository`/`criarHttpCategoriaRepository` direto num composable de tela,
// mesmo padrão de `useNavegacao` (T-0204) e `useRelacionamento` (T-0218).

function umSlug(valor: string): Slug {
  const resultado = Slug.de(valor)
  if (!resultado.ok) throw new Error('slug de prova inválido')
  return resultado.valor
}

function umaCategoriaRepositoryFalsa(categoria: Categoria | undefined): CategoriaRepository {
  return {
    obter: async (slug) =>
      categoria ? ok(categoria) : falha({ tipo: 'CategoriaNaoEncontrada', slug: slug.valor }),
  }
}

function umaLista() {
  return {
    itens: [umProdutoResumo()],
    paginacao: { pagina: 1, porPagina: 12, total: 1, totalPaginas: 1 },
    facetas: [],
    ordenacoes: [{ valor: 'mais_vendidos' as const, rotulo: 'Mais vendidos' }],
  }
}

function montar(
  produtoRepository: ReturnType<typeof criarProdutoRepositoryFalso>,
  categoriaRepository: CategoriaRepository,
) {
  const ComponenteDeProva = defineComponent({
    setup() {
      return useCatalogo()
    },
    template: '<div />',
  })
  return mountSuspended(ComponenteDeProva, {
    global: {
      provide: {
        [SIMBOLO_PRODUTO_REPOSITORY as unknown as string]: produtoRepository,
        [SIMBOLO_CATEGORIA_REPOSITORY as unknown as string]: categoriaRepository,
      },
    },
  })
}

describe('useCatalogo (composable)', () => {
  test('devolve listarProdutos e obterCategoria prontos, repassando à porta injetada', async () => {
    const produtoRepository = criarProdutoRepositoryFalso()
    const lista = umaLista()
    produtoRepository.programarSucesso(lista)
    const categoria: Categoria = {
      slug: umSlug('pneus-para-carros'),
      tipo: 'departamento',
      titulo: 'Pneus para carros',
      migalhas: [],
      seo: { titulo: 'Pneus para carros | TireShop', descricao: 'desc' },
      faq: [],
    }
    const categoriaRepository = umaCategoriaRepositoryFalsa(categoria)

    const wrapper = await montar(produtoRepository, categoriaRepository)
    const vm = wrapper.vm as unknown as ReturnType<typeof useCatalogo>

    const listagem = await vm.listarProdutos(CriterioDeListagem.inicial('pneus-para-carros'))
    if (!listagem.ok) throw new Error('esperava sucesso')
    expect(listagem.valor).toEqual(lista)

    const categoriaObtida = await vm.obterCategoria(umSlug('pneus-para-carros'))
    if (!categoriaObtida.ok) throw new Error('esperava sucesso')
    expect(categoriaObtida.valor).toEqual(categoria)
  })

  test('com o provedor trocado no teste, os casos de uso usam os falsos programados', async () => {
    const produtoRepository = criarProdutoRepositoryFalso()
    produtoRepository.programarFalha(erroDeRede('tempo esgotado'))
    const categoriaRepository = umaCategoriaRepositoryFalsa(undefined)

    const wrapper = await montar(produtoRepository, categoriaRepository)
    const vm = wrapper.vm as unknown as ReturnType<typeof useCatalogo>

    const listagem = await vm.listarProdutos(CriterioDeListagem.inicial('pneus-para-carros'))
    if (listagem.ok) throw new Error('esperava falha')
    expect(listagem.erro.tipo).toBe('ErroDeRede')

    const categoriaObtida = await vm.obterCategoria(umSlug('nao-existe'))
    if (categoriaObtida.ok) throw new Error('esperava falha')
    expect(categoriaObtida.erro.tipo).toBe('CategoriaNaoEncontrada')
  })

  test('em SSR, cada requisição recebe a própria instância, sem estado compartilhado', async () => {
    const produtoRepositoryA = criarProdutoRepositoryFalso()
    produtoRepositoryA.programarSucesso(umaLista())
    const produtoRepositoryB = criarProdutoRepositoryFalso()
    produtoRepositoryB.programarSucesso(umaLista())

    const wrapperA = await montar(produtoRepositoryA, umaCategoriaRepositoryFalsa(undefined))
    const wrapperB = await montar(produtoRepositoryB, umaCategoriaRepositoryFalsa(undefined))
    const vmA = wrapperA.vm as unknown as ReturnType<typeof useCatalogo>
    const vmB = wrapperB.vm as unknown as ReturnType<typeof useCatalogo>

    await vmA.listarProdutos(CriterioDeListagem.inicial('pneus-para-carros'))
    await vmB.listarProdutos(CriterioDeListagem.inicial('carros-aro-17'))
    await vmB.listarProdutos(CriterioDeListagem.inicial('carros-aro-17'))

    expect(produtoRepositoryA.chamadas).toHaveLength(1)
    expect(produtoRepositoryB.chamadas).toHaveLength(2)
  })

  // T-0416 · REQ-04-17, REQ-04-24: a página de produto usa a mesma porta injetada.
  test('passa a devolver também obterProduto e listarRelacionados, pela porta injetada', async () => {
    const produtoRepository = criarProdutoRepositoryFalso()
    const produto = umProduto()
    produtoRepository.programarProduto(produto)
    produtoRepository.programarRelacionados([umProdutoResumo({ id: '2715' })])

    const wrapper = await montar(produtoRepository, umaCategoriaRepositoryFalsa(undefined))
    const vm = wrapper.vm as unknown as ReturnType<typeof useCatalogo>

    expect(await vm.obterProduto('3084')).toEqual({ ok: true, valor: produto })
    const relacionados = await vm.listarRelacionados('3084')
    if (!relacionados.ok) throw new Error('esperava sucesso')
    expect(relacionados.valor.map((p) => p.id)).toEqual(['2715'])
    expect(produtoRepository.chamadasDeObter).toEqual(['3084'])
    expect(produtoRepository.chamadasDeRelacionados).toEqual(['3084'])
  })

  // T-0810 · REQ-08-01, REQ-08-03: os casos de uso do Comparar, pela mesma porta injetada.
  test('passa a devolver também compararProdutos e listarCandidatos, pela porta injetada', async () => {
    const produtoRepository = criarProdutoRepositoryFalso()
    produtoRepository.programarProduto(umProduto())
    produtoRepository.programarProduto(umProduto({ id: '4223' }))
    produtoRepository.programarSucesso(umaLista())

    const wrapper = await montar(produtoRepository, umaCategoriaRepositoryFalsa(undefined))
    const vm = wrapper.vm as unknown as ReturnType<typeof useCatalogo>

    const comparados = await vm.compararProdutos(['4223', '3084'])
    if (!comparados.ok) throw new Error('esperava sucesso')
    expect(comparados.valor.produtos.map((p) => p.id)).toEqual(['4223', '3084'])
    const candidatos = await vm.listarCandidatos({ medida: '225/45 R17' })
    if (!candidatos.ok) throw new Error('esperava sucesso')
    expect(produtoRepository.chamadas[0]?.porPagina).toBe(48)
  })
})
