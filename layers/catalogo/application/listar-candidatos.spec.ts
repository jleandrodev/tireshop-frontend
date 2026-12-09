import { describe, expect, test } from 'vitest'
import { erroDeRede } from '#layers/shared'
import { criarProdutoRepositoryFalso } from './__falsos__/produto-repository-falso'
import { criarListarCandidatos } from './listar-candidatos'
import { listarProdutos } from './listar-produtos'
import { CriterioDeListagem, POR_PAGINA } from '../domain/criterio-de-listagem'
import { umProdutoResumo } from '../domain/__fabricas__/produto'
import type { Faceta } from '../domain/faceta'
import type { ListaDeProdutos } from '../domain/portas'

// T-0806 · REQ-08-03: a lista do seletor do Comparar, com o `ProdutoRepositoryFalso`. Ajuste do
// cliente (01/12/2026): Largura/Altura/Aro separados e só pneus com estoque.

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
      { valor: '225/50 R18', rotulo: '225/50 R18', total: 3 },
      { valor: '195/65 R15', rotulo: '195/65 R15', total: 0 },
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
  test('sem medida escolhida, faz um pedido só: sem categoria, 48 por página, só com estoque', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarSucesso(umaLista())

    await criarListarCandidatos(repositorio)({})

    expect(repositorio.chamadas).toHaveLength(1)
    const pedido = repositorio.chamadas[0]
    expect(pedido?.categoria).toBeUndefined()
    expect(pedido?.porPagina).toBe(48)
    expect(pedido?.facetas).toEqual(new Map([['disponibilidade', new Set(['em_estoque'])]]))
  })

  test('com largura 225, pede à API as medidas que combinam (225/45 R17 e 225/50 R18)', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarSucesso(umaLista())

    await criarListarCandidatos(repositorio)({ largura: '225' })

    expect(repositorio.chamadas).toHaveLength(2)
    expect(repositorio.chamadas[1]?.facetas.get('medida')).toEqual(
      new Set(['225/45 R17', '225/50 R18']),
    )
  })

  test('largura, altura e aro juntos pedem uma medida só', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarSucesso(umaLista())

    await criarListarCandidatos(repositorio)({ largura: '225', altura: '45', aro: '17' })

    expect(repositorio.chamadas[1]?.facetas.get('medida')).toEqual(new Set(['225/45 R17']))
  })

  test('combinação sem medida disponível devolve lista vazia, sem segundo pedido', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarSucesso(umaLista())

    const resultado = await criarListarCandidatos(repositorio)({ largura: '225', aro: '15' })

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(repositorio.chamadas).toHaveLength(1)
    expect(resultado.valor.itens).toEqual([])
  })

  test('repassa marca e faixa de preço quando escolhidas; filtro vazio não é enviado', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarSucesso(umaLista())

    await criarListarCandidatos(repositorio)({ largura: '', marca: 'hankook', preco: '0-450' })

    expect(repositorio.chamadas[0]?.facetas).toEqual(
      new Map([
        ['marca', new Set(['hankook'])],
        ['preco', new Set(['0-450'])],
        ['disponibilidade', new Set(['em_estoque'])],
      ]),
    )
  })

  test('descarta o que vier sem estoque, mesmo que a API não filtre', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarSucesso(
      umaLista({
        itens: [
          umProdutoResumo({ id: '3084' }),
          umProdutoResumo({ id: '4360', disponibilidade: 'sem_estoque' }),
        ],
      }),
    )

    const resultado = await criarListarCandidatos(repositorio)({})

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.itens.map((item) => item.id)).toEqual(['3084'])
  })

  test('as opções de Largura, Altura e Aro saem da faceta medida, ordenadas, sem medida com total 0', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarSucesso(umaLista())

    const resultado = await criarListarCandidatos(repositorio)({})

    if (!resultado.ok) throw new Error('esperava sucesso')
    const { opcoes } = resultado.valor
    expect(opcoes.largura.map((opcao) => opcao.valor)).toEqual(['205', '225'])
    expect(opcoes.altura.map((opcao) => opcao.valor)).toEqual(['45', '50', '55'])
    expect(opcoes.aro.map((opcao) => opcao.valor)).toEqual(['17', '18'])
    expect(opcoes.largura.find((opcao) => opcao.valor === '225')?.total).toBe(9)
    expect(opcoes.marca.map((opcao) => opcao.rotulo)).toEqual(['Hankook'])
    expect(opcoes.preco.map((opcao) => opcao.rotulo)).toEqual(['Até R$ 450'])
  })

  test('cada filtro de medida só mostra o que combina com os outros dois escolhidos', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarSucesso(umaLista())

    const resultado = await criarListarCandidatos(repositorio)({ largura: '225', altura: '50' })

    if (!resultado.ok) throw new Error('esperava sucesso')
    const { opcoes } = resultado.valor
    expect(opcoes.largura.map((opcao) => opcao.valor)).toEqual(['225'])
    expect(opcoes.altura.map((opcao) => opcao.valor)).toEqual(['45', '50'])
    expect(opcoes.aro.map((opcao) => opcao.valor)).toEqual(['18'])
  })

  test('opção de marca com total 0 não vira opção, a não ser a escolhida', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarSucesso(umaLista())

    const semEscolha = await criarListarCandidatos(repositorio)({})
    const comEscolha = await criarListarCandidatos(repositorio)({ marca: 'nexen' })

    if (!semEscolha.ok || !comEscolha.ok) throw new Error('esperava sucesso')
    expect(semEscolha.valor.opcoes.marca.map((opcao) => opcao.valor)).toEqual(['hankook'])
    expect(comEscolha.valor.opcoes.marca.map((opcao) => opcao.valor)).toEqual(['hankook', 'nexen'])
  })

  test('um valor escolhido que sumiu das opções de medida continua na lista, com total 0', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarSucesso(umaLista())

    const resultado = await criarListarCandidatos(repositorio)({ largura: '999' })

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.opcoes.largura.map((opcao) => opcao.valor)).toContain('999')
  })

  test('sem a faceta na resposta, os filtros ficam sem opções', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarSucesso(umaLista({ facetas: [] }))

    const resultado = await criarListarCandidatos(repositorio)({})

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.opcoes).toEqual({
      largura: [],
      altura: [],
      aro: [],
      marca: [],
      preco: [],
    })
  })

  test('lista vazia é sucesso, com as opções', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarSucesso(
      umaLista({ itens: [], paginacao: { pagina: 1, porPagina: 48, total: 0, totalPaginas: 0 } }),
    )

    const resultado = await criarListarCandidatos(repositorio)({ marca: 'hankook' })

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.itens).toEqual([])
    expect(resultado.valor.opcoes.largura).toHaveLength(2)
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

    await listarProdutos(repositorio, CriterioDeListagem.inicial())

    expect(repositorio.chamadas[0]?.porPagina).toBe(POR_PAGINA)
  })
})
