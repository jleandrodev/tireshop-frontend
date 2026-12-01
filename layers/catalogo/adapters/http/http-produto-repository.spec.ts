import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  criarClienteHttp,
  criarClienteHttpFalso,
  erroDeContrato,
  erroDeRede,
  erroDeValidacao,
  naoEncontrado,
} from '#layers/shared'
import { describe, expect, test } from 'vitest'
import { CriterioDeListagem } from '../../domain/criterio-de-listagem'
import { criarHttpProdutoRepository } from './http-produto-repository'
import { ListaDeProdutosSchema } from './lista-de-produtos.schema'
import { ProdutosParaCompararSchema } from './produtos-para-comparar.schema'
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

// T-0807 · REQ-08-17 (docs/api/endpoints/catalogo.md, "GET /produtos/comparar"): `porIds`.
describe('criarHttpProdutoRepository: porIds', () => {
  function comparar(): { itens: Record<string, unknown>[] } {
    return fixture('produtos-comparar') as { itens: Record<string, unknown>[] }
  }

  test('produtos-comparar.json valida no ProdutosParaCompararSchema', () => {
    expect(ProdutosParaCompararSchema.safeParse(comparar()).success).toBe(true)
  })

  test("porIds(['3084','3026','4223']) faz GET /produtos/comparar?ids=3084,3026,4223, um parâmetro só", async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso('/produtos/comparar', comparar())
    const repositorio = criarHttpProdutoRepository(clienteHttp)

    await repositorio.porIds(['3084', '3026', '4223'])

    expect(clienteHttp.chamadas).toEqual([
      {
        metodo: 'GET',
        caminho: '/produtos/comparar',
        corpo: undefined,
        consulta: { ids: '3084,3026,4223' },
      },
    ])
  })

  test('na URL de verdade, `ids` aparece uma vez e, decodificado, tem as vírgulas', async () => {
    const urls: string[] = []
    const clienteHttp = criarClienteHttp({
      apiBase: 'https://api.exemplo',
      fetch: async (url) => {
        urls.push(String(url))
        return new Response(JSON.stringify(comparar()), { status: 200 })
      },
    })

    await criarHttpProdutoRepository(clienteHttp).porIds(['3084', '3026', '4223'])

    const url = new URL(urls[0]!)
    expect(url.pathname).toBe('/produtos/comparar')
    expect(url.searchParams.getAll('ids')).toEqual(['3084,3026,4223'])
  })

  test('produtos-comparar.json vira 3 Produto, na ordem recebida', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso('/produtos/comparar', comparar())
    const repositorio = criarHttpProdutoRepository(clienteHttp)

    const resultado = await repositorio.porIds(['3084', '3026', '4223'])

    if (!resultado.ok) throw new Error('esperava sucesso: ' + JSON.stringify(resultado.erro))
    expect(resultado.valor.map((produto) => produto.id)).toEqual(['3084', '3026', '4223'])
    expect(resultado.valor[1]?.desenho).toBeUndefined()
    expect(resultado.valor[2]?.ficha.find((linha) => linha.rotulo === 'Treadwear')?.valor).toBe(
      '200',
    )
  })

  test('resposta com 2 itens para 3 códigos pedidos é aceita (código inexistente é omitido)', async () => {
    const clienteHttp = criarClienteHttpFalso()
    const resposta = comparar()
    clienteHttp.programarSucesso('/produtos/comparar', {
      itens: [resposta.itens[0], resposta.itens[2]],
    })
    const repositorio = criarHttpProdutoRepository(clienteHttp)

    const resultado = await repositorio.porIds(['3084', '9999', '4223'])

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.map((produto) => produto.id)).toEqual(['3084', '4223'])
  })

  test('422 vira ErroDeValidacao', async () => {
    const clienteHttp = criarClienteHttpFalso()
    const erro = erroDeValidacao([{ campo: 'ids', mensagem: 'Informe de 2 a 4 códigos.' }])
    clienteHttp.programarFalha('/produtos/comparar', erro)
    const repositorio = criarHttpProdutoRepository(clienteHttp)

    expect(await repositorio.porIds(['3084'])).toEqual({ ok: false, erro })
  })

  test('resposta fora do contrato vira ErroDeContrato, com o endpoint e o caminho', async () => {
    const clienteHttp = criarClienteHttpFalso()
    const resposta = comparar()
    delete resposta.itens[1]!.galeria
    clienteHttp.programarSucesso('/produtos/comparar', resposta)
    const repositorio = criarHttpProdutoRepository(clienteHttp)

    const resultado = await repositorio.porIds(['3084', '3026', '4223'])

    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro).toMatchObject({
      tipo: 'ErroDeContrato',
      endpoint: 'GET /produtos/comparar',
      caminho: 'itens.1.galeria',
    })
  })

  test('produto que o domínio recusa (HTML fora da lista branca) vira ErroDeContrato', async () => {
    const clienteHttp = criarClienteHttpFalso()
    const resposta = comparar()
    resposta.itens[0]!.descricaoHtml = '<script>x</script>'
    clienteHttp.programarSucesso('/produtos/comparar', resposta)
    const repositorio = criarHttpProdutoRepository(clienteHttp)

    const resultado = await repositorio.porIds(['3084', '3026', '4223'])

    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.tipo).toBe('ErroDeContrato')
  })

  test('falha de rede vira ErroDeRede; 404 inesperado, ErroDeContrato', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarFalha('/produtos/comparar', erroDeRede('tempo esgotado'))
    const repositorio = criarHttpProdutoRepository(clienteHttp)

    const rede = await repositorio.porIds(['3084', '3026'])
    clienteHttp.programarFalha('/produtos/comparar', naoEncontrado('x'))
    const naoAchou = await repositorio.porIds(['3084', '3026'])

    if (rede.ok || naoAchou.ok) throw new Error('esperava falha')
    expect(rede.erro.tipo).toBe('ErroDeRede')
    expect(naoAchou.erro).toEqual(
      erroDeContrato(
        'GET /produtos/comparar',
        '',
        'resposta inesperada do servidor: NaoEncontrado',
      ),
    )
  })
})

// T-0904 · REQ-09-04: a vitrine de ofertas da Home pela mesma porta `listar`, sem mudar o contrato.
describe('criarHttpProdutoRepository: vitrine de ofertas', () => {
  test('o critério de vitrine monta GET /produtos?vitrine=ofertas&porPagina=8, sem categoria e sem facetas', async () => {
    const urls: string[] = []
    const clienteHttp = criarClienteHttp({
      apiBase: 'https://api.exemplo',
      fetch: async (url) => {
        urls.push(String(url))
        return new Response(JSON.stringify(fixture('produtos-vitrine-ofertas')), { status: 200 })
      },
    })

    await criarHttpProdutoRepository(clienteHttp).listar(CriterioDeListagem.daVitrine('ofertas'))

    const url = new URL(urls[0]!)
    expect(url.pathname).toBe('/produtos')
    expect([...url.searchParams.entries()]).toEqual([
      ['vitrine', 'ofertas'],
      ['porPagina', '8'],
    ])
  })

  test('produtos-vitrine-ofertas.json (8 itens, facetas: []) vira lista de 8 ProdutoResumo', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso('/produtos', fixture('produtos-vitrine-ofertas'))

    const resultado = await criarHttpProdutoRepository(clienteHttp).listar(
      CriterioDeListagem.daVitrine('ofertas'),
    )

    if (!resultado.ok) throw new Error('esperava sucesso: ' + JSON.stringify(resultado.erro))
    expect(resultado.valor.itens).toHaveLength(8)
    expect(resultado.valor.itens[0]?.id).toBe('3084')
    expect(resultado.valor.facetas).toEqual([])
  })

  test('o critério comum da listagem continua montando a URL de antes (sem vitrine)', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso('/produtos', fixture('produtos-lista'))

    await criarHttpProdutoRepository(clienteHttp).listar(
      CriterioDeListagem.inicial('pneus-para-carros'),
    )

    expect(clienteHttp.chamadas[0]?.consulta).toEqual({
      categoria: 'pneus-para-carros',
      ordem: 'mais_vendidos',
      pagina: 1,
      porPagina: 12,
    })
  })

  test('resposta fora do contrato vira ErroDeContrato', async () => {
    const clienteHttp = criarClienteHttpFalso()
    const resposta = fixture('produtos-vitrine-ofertas') as Record<string, unknown>
    delete resposta.itens
    clienteHttp.programarSucesso('/produtos', resposta)

    const resultado = await criarHttpProdutoRepository(clienteHttp).listar(
      CriterioDeListagem.daVitrine('ofertas'),
    )

    expect(resultado).toMatchObject({ ok: false, erro: { tipo: 'ErroDeContrato' } })
  })
})
