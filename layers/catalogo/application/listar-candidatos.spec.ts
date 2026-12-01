import { describe, expect, test } from 'vitest'
import { erroDeRede } from '#layers/shared'
import { criarProdutoRepositoryFalso } from './__falsos__/produto-repository-falso'
import { criarListarCandidatos } from './listar-candidatos'
import { listarProdutos } from './listar-produtos'
import { CriterioDeListagem, POR_PAGINA } from '../domain/criterio-de-listagem'
import { umProdutoResumo } from '../domain/__fabricas__/produto'
import type { Faceta } from '../domain/faceta'
import type { ListaDeProdutos } from '../domain/portas'

// T-0806 · REQ-08-03: a lista do seletor do Comparar, com o `ProdutoRepositoryFalso`.

const FACETAS: Faceta[] = [
  {
    chave: 'aro',
    rotulo: 'Aro',
    opcoes: [{ valor: '17', rotulo: 'Aro 17', total: 6 }],
  },
  {
    chave: 'medida',
    rotulo: 'Medida',
    opcoes: [
      { valor: '205/55 R17', rotulo: '205/55 R17', total: 2 },
      { valor: '225/45 R17', rotulo: '225/45 R17', total: 6 },
    ],
  },
  {
    chave: 'marca',
    rotulo: 'Marca',
    opcoes: [
      { valor: 'hankook', rotulo: 'Hankook', total: 1 },
      { valor: 'nexen', rotulo: 'Nexen', total: 0 },
    ],
  },
  {
    chave: 'preco',
    rotulo: 'Preço à vista',
    opcoes: [
      { valor: '0-450', rotulo: 'Até R$ 450', total: 2 },
      { valor: '550-99999', rotulo: 'Acima de R$ 550', total: 0 },
    ],
  },
]

function umaLista(sobrescritas: Partial<ListaDeProdutos> = {}): ListaDeProdutos {
  return {
    itens: [umProdutoResumo(), umProdutoResumo({ id: '4223' })],
    paginacao: { pagina: 1, porPagina: 48, total: 2, totalPaginas: 1 },
    facetas: FACETAS,
    ordenacoes: [{ valor: 'mais_vendidos', rotulo: 'Mais vendidos' }],
    ...sobrescritas,
  }
}

describe('listarCandidatos', () => {
  test('com a medida "225/45 R17", pede à porta essa medida, sem categoria, com 48 por página', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarSucesso(umaLista())

    await criarListarCandidatos(repositorio)({ medida: '225/45 R17' })

    const pedido = repositorio.chamadas[0]
    expect(pedido?.categoria).toBeUndefined()
    expect(pedido?.porPagina).toBe(48)
    expect(pedido?.facetas).toEqual(new Map([['medida', new Set(['225/45 R17'])]]))
  })

  test('repassa marca e faixa de preço quando escolhidas; filtro vazio não é enviado', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarSucesso(umaLista())

    await criarListarCandidatos(repositorio)({ medida: '', marca: 'hankook', preco: '0-450' })

    expect(repositorio.chamadas[0]?.facetas).toEqual(
      new Map([
        ['marca', new Set(['hankook'])],
        ['preco', new Set(['0-450'])],
      ]),
    )
  })

  test('devolve os itens e as opções dos três filtros, tiradas das facetas medida, marca e preco', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    const lista = umaLista()
    repositorio.programarSucesso(lista)

    const resultado = await criarListarCandidatos(repositorio)({})

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.itens).toEqual(lista.itens)
    expect(resultado.valor.opcoes.medida.map((opcao) => opcao.valor)).toEqual([
      '205/55 R17',
      '225/45 R17',
    ])
    expect(resultado.valor.opcoes.marca.map((opcao) => opcao.rotulo)).toEqual(['Hankook'])
    expect(resultado.valor.opcoes.preco.map((opcao) => opcao.rotulo)).toEqual(['Até R$ 450'])
  })

  test('opção de faceta com total 0 não vira opção de filtro, a não ser a escolhida', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarSucesso(umaLista())

    const semEscolha = await criarListarCandidatos(repositorio)({})
    const comEscolha = await criarListarCandidatos(repositorio)({ marca: 'nexen' })

    if (!semEscolha.ok || !comEscolha.ok) throw new Error('esperava sucesso')
    expect(semEscolha.valor.opcoes.marca.map((opcao) => opcao.valor)).toEqual(['hankook'])
    expect(comEscolha.valor.opcoes.marca.map((opcao) => opcao.valor)).toEqual(['hankook', 'nexen'])
  })

  test('sem a faceta na resposta, o filtro fica sem opções', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarSucesso(umaLista({ facetas: [] }))

    const resultado = await criarListarCandidatos(repositorio)({})

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.opcoes).toEqual({ medida: [], marca: [], preco: [] })
  })

  test('lista vazia é sucesso, com as opções', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarSucesso(
      umaLista({ itens: [], paginacao: { pagina: 1, porPagina: 48, total: 0, totalPaginas: 0 } }),
    )

    const resultado = await criarListarCandidatos(repositorio)({ marca: 'hankook' })

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.itens).toEqual([])
    expect(resultado.valor.opcoes.medida).toHaveLength(2)
  })

  test('erro da porta sai como Result de falha', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarFalha(erroDeRede('tempo esgotado'))

    const resultado = await criarListarCandidatos(repositorio)({})

    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.tipo).toBe('ErroDeRede')
  })

  test('listarProdutos (a listagem) continua com 12 por página', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarSucesso(umaLista())

    await listarProdutos(repositorio, CriterioDeListagem.doSeletor({}))

    expect(repositorio.chamadas[0]?.porPagina).toBe(POR_PAGINA)
  })
})
