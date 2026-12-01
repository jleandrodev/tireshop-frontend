import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { criarClienteHttpFalso, erroDeRede, naoEncontrado } from '#layers/shared'
import { describe, expect, test } from 'vitest'
import { CriterioDeListagem } from '../../domain/criterio-de-listagem'
import { criarHttpProdutoRepository } from './http-produto-repository'
import { ListaDeProdutosSchema } from './lista-de-produtos.schema'
import { RelacionadosSchema } from './relacionados.schema'

// T-0309 · REQ-03-06, REQ-03-07 (docs/api/openapi.yaml, ListaDeProdutos): o adaptador HTTP do
// contexto — o DTO nunca sai de adapters/, só a `ListaDeProdutos` do domínio.

const raiz = join(import.meta.dirname, '..', '..', '..', '..')

function fixture(nome: string): unknown {
  return JSON.parse(readFileSync(join(raiz, 'mocks', 'fixtures', `${nome}.json`), 'utf8'))
}

describe('ListaDeProdutosSchema', () => {
  test.each([
    'produtos-lista',
    'produtos-lista-pagina-3',
    'produtos-lista-medida-225-45-r17',
    'produtos-vitrine-ofertas',
    'produtos-lista-vazia',
  ])('%s.json valida no schema', (nome) => {
    expect(ListaDeProdutosSchema.safeParse(fixture(nome)).success).toBe(true)
  })

  test('recusa resposta sem total, com o caminho do campo', () => {
    const resposta = fixture('produtos-lista') as Record<string, unknown>
    delete resposta.total

    const resultado = ListaDeProdutosSchema.safeParse(resposta)

    expect(resultado.success).toBe(false)
    if (resultado.success) throw new Error('esperava falha')
    expect(resultado.error.issues[0]?.path).toEqual(['total'])
  })
})

describe('criarHttpProdutoRepository', () => {
  test('monta GET /produtos com categoria, facetas repetidas, ordem, página e porPagina', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso('/produtos', fixture('produtos-lista'))
    const repositorio = criarHttpProdutoRepository(clienteHttp)
    const criterio = CriterioDeListagem.inicial('pneus-para-carros')
      .alternar('aro', '17')
      .alternar('aro', '18')
      .alternar('marca', 'hankook')
      .comOrdem('menor_preco')
      .irParaPagina(2)

    await repositorio.listar(criterio)

    expect(clienteHttp.chamadas).toEqual([
      {
        metodo: 'GET',
        caminho: '/produtos',
        corpo: undefined,
        consulta: {
          categoria: 'pneus-para-carros',
          aro: ['17', '18'],
          marca: ['hankook'],
          ordem: 'menor_preco',
          pagina: 2,
          porPagina: 12,
        },
      },
    ])
  })

  test('resposta válida vira ListaDeProdutos com facetas e paginação', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso('/produtos', fixture('produtos-lista'))
    const repositorio = criarHttpProdutoRepository(clienteHttp)

    const resultado = await repositorio.listar(CriterioDeListagem.inicial('pneus-para-carros'))

    if (!resultado.ok) throw new Error('esperava sucesso: ' + JSON.stringify(resultado.erro))
    expect(resultado.valor.itens.length).toBeGreaterThan(0)
    expect(resultado.valor.paginacao).toEqual({
      pagina: 1,
      porPagina: 12,
      total: 26,
      totalPaginas: 3,
    })
    expect(resultado.valor.facetas.length).toBeGreaterThan(0)
  })

  test('a fixture produtos-lista-vazia.json vira lista vazia, sem erro', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso('/produtos', fixture('produtos-lista-vazia'))
    const repositorio = criarHttpProdutoRepository(clienteHttp)

    const resultado = await repositorio.listar(CriterioDeListagem.inicial('pneus-para-carros'))

    if (!resultado.ok) throw new Error('esperava sucesso: ' + JSON.stringify(resultado.erro))
    expect(resultado.valor.itens).toHaveLength(0)
    expect(resultado.valor.paginacao.total).toBe(0)
  })

  test('falha de rede vira ErroDeRede', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarFalha('/produtos', erroDeRede('tempo esgotado'))
    const repositorio = criarHttpProdutoRepository(clienteHttp)

    const resultado = await repositorio.listar(CriterioDeListagem.inicial('pneus-para-carros'))

    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.tipo).toBe('ErroDeRede')
  })
})

// T-0410 · REQ-04-17, REQ-04-24 (docs/api/openapi.yaml): `obter` e `relacionados`.
describe('criarHttpProdutoRepository: obter', () => {
  test("obter('3084') faz GET /produtos/3084 e devolve o Produto", async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso('/produtos/3084', fixture('produto-3084'))
    const repositorio = criarHttpProdutoRepository(clienteHttp)

    const resultado = await repositorio.obter('3084')

    expect(clienteHttp.chamadas).toEqual([
      { metodo: 'GET', caminho: '/produtos/3084', corpo: undefined, consulta: undefined },
    ])
    if (!resultado.ok) throw new Error('esperava sucesso: ' + JSON.stringify(resultado.erro))
    expect(resultado.valor.id).toBe('3084')
    expect(resultado.valor.nome).toContain('Ventus Prime 2 K115')
  })

  test('o código vai codificado na URL', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarFalha('/produtos/a%2Fb%20c', naoEncontrado('x'))
    const repositorio = criarHttpProdutoRepository(clienteHttp)

    await repositorio.obter('a/b c')

    expect(clienteHttp.chamadas[0]?.caminho).toBe('/produtos/a%2Fb%20c')
  })

  test('404 (erro-404.json) vira ProdutoNaoEncontrado', async () => {
    const clienteHttp = criarClienteHttpFalso()
    const problema = fixture('erro-404') as { title: string }
    clienteHttp.programarFalha('/produtos/9999', naoEncontrado(problema.title))
    const repositorio = criarHttpProdutoRepository(clienteHttp)

    const resultado = await repositorio.obter('9999')

    expect(resultado).toEqual({ ok: false, erro: { tipo: 'ProdutoNaoEncontrado', id: '9999' } })
  })

  test('resposta fora do contrato vira ErroDeContrato com o endpoint e o caminho', async () => {
    const clienteHttp = criarClienteHttpFalso()
    const resposta = fixture('produto-3084') as Record<string, unknown>
    delete resposta.galeria
    clienteHttp.programarSucesso('/produtos/3084', resposta)
    const repositorio = criarHttpProdutoRepository(clienteHttp)

    const resultado = await repositorio.obter('3084')

    expect(resultado.ok).toBe(false)
    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro).toMatchObject({
      tipo: 'ErroDeContrato',
      endpoint: 'GET /produtos/3084',
      caminho: 'galeria',
    })
  })

  test('falha de rede e 5xx viram ErroDeRede', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarFalha('/produtos/3084', erroDeRede('a API respondeu 503'))
    const repositorio = criarHttpProdutoRepository(clienteHttp)

    const resultado = await repositorio.obter('3084')

    expect(resultado.ok).toBe(false)
    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.tipo).toBe('ErroDeRede')
  })
})

describe('criarHttpProdutoRepository: relacionados', () => {
  test('produto-3084-relacionados.json valida no schema', () => {
    expect(RelacionadosSchema.safeParse(fixture('produto-3084-relacionados')).success).toBe(true)
  })

  test("relacionados('3084') faz GET /produtos/3084/relacionados e devolve 4 ProdutoResumo", async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso(
      '/produtos/3084/relacionados',
      fixture('produto-3084-relacionados'),
    )
    const repositorio = criarHttpProdutoRepository(clienteHttp)

    const resultado = await repositorio.relacionados('3084')

    expect(clienteHttp.chamadas[0]).toMatchObject({
      metodo: 'GET',
      caminho: '/produtos/3084/relacionados',
    })
    if (!resultado.ok) throw new Error('esperava sucesso: ' + JSON.stringify(resultado.erro))
    expect(resultado.valor.map((p) => p.id)).toEqual(['2715', '2716', '3817', '3162'])
  })

  test('{ "itens": [] } vira lista vazia, sem erro', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso('/produtos/3084/relacionados', { itens: [] })
    const repositorio = criarHttpProdutoRepository(clienteHttp)

    expect(await repositorio.relacionados('3084')).toEqual({ ok: true, valor: [] })
  })

  test('falha de rede e 5xx viram ErroDeRede', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarFalha('/produtos/3084/relacionados', erroDeRede('a API respondeu 500'))
    const repositorio = criarHttpProdutoRepository(clienteHttp)

    const resultado = await repositorio.relacionados('3084')

    expect(resultado.ok).toBe(false)
    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.tipo).toBe('ErroDeRede')
  })

  test('404 nos relacionados vira ErroDeContrato (a seção some, não a página)', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarFalha('/produtos/3084/relacionados', naoEncontrado('x'))
    const repositorio = criarHttpProdutoRepository(clienteHttp)

    const resultado = await repositorio.relacionados('3084')

    expect(resultado.ok).toBe(false)
    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.tipo).toBe('ErroDeContrato')
  })
})
