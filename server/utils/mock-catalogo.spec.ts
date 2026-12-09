import { describe, expect, test } from 'vitest'
import { CategoriaSchema } from '../../layers/catalogo/adapters/http/categoria.schema'
import { ListaDeProdutosSchema } from '../../layers/catalogo/adapters/http/lista-de-produtos.schema'
import { lerFixtureJson } from './mock'
import {
  encontrarCategoria,
  FAIXAS_DE_PRECO,
  montarListaDeProdutos,
  type CategoriaBase,
  type ProdutoBase,
} from './mock-catalogo'

// T-0311 · REQ-03-05, REQ-03-06, REQ-03-09: a lógica pura (mesmo padrão da T-0008) — lê
// mocks/fixtures/_base/produtos.json e categorias.json de verdade, para os números baterem com
// o resto do contrato (26 pneus em "pneus-para-carros", como as outras fixtures já fixam).

async function dados(): Promise<{
  produtos: readonly ProdutoBase[]
  categorias: readonly CategoriaBase[]
}> {
  return {
    produtos: (await lerFixtureJson('_base/produtos')) as ProdutoBase[],
    categorias: (await lerFixtureJson('_base/categorias')) as CategoriaBase[],
  }
}

describe('montarListaDeProdutos', () => {
  test('?categoria=pneus-para-carros devolve 12 itens, total 26 e 3 páginas', async () => {
    const { produtos, categorias } = await dados()

    const resultado = montarListaDeProdutos(produtos, categorias, {
      categoria: 'pneus-para-carros',
    })

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.corpo.itens).toHaveLength(12)
    expect(resultado.corpo.total).toBe(26)
    expect(resultado.corpo.totalPaginas).toBe(3)
    expect(resultado.corpo.pagina).toBe(1)
    expect(resultado.corpo.porPagina).toBe(12)
  })

  test('?categoria=pneus-para-carros&aro=17 só devolve aro 17', async () => {
    const { produtos, categorias } = await dados()

    const resultado = montarListaDeProdutos(produtos, categorias, {
      categoria: 'pneus-para-carros',
      aro: ['17'],
      porPagina: 48,
    })

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.corpo.total).toBe(24)
    expect(resultado.corpo.itens.every((item) => item.medida.aro === '17')).toBe(true)
  })

  test('marca=hankook&marca=fortune combina com OU dentro da faceta e E entre facetas', async () => {
    const { produtos, categorias } = await dados()

    const resultado = montarListaDeProdutos(produtos, categorias, {
      categoria: 'pneus-para-carros',
      aro: ['17'],
      marca: ['hankook', 'fortune'],
      porPagina: 48,
    })

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.corpo.total).toBe(14)
    expect(
      resultado.corpo.itens.every((item) => ['hankook', 'fortune'].includes(item.marca.slug)),
    ).toBe(true)
    expect(resultado.corpo.itens.every((item) => item.medida.aro === '17')).toBe(true)
  })

  test('a contagem de cada faceta considera os outros filtros, não o da própria', async () => {
    const { produtos, categorias } = await dados()

    const resultado = montarListaDeProdutos(produtos, categorias, {
      categoria: 'pneus-para-carros',
      marca: ['hankook'],
    })

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.corpo.total).toBe(3)

    const facetaMarca = resultado.corpo.facetas.find((faceta) => faceta.chave === 'marca')!
    expect(facetaMarca.opcoes.length).toBeGreaterThan(1)
    expect(facetaMarca.opcoes.find((opcao) => opcao.valor === 'fortune')?.total).toBe(11)

    const facetaAro = resultado.corpo.facetas.find((faceta) => faceta.chave === 'aro')!
    expect(facetaAro.opcoes).toEqual([{ valor: '17', rotulo: 'Aro 17', total: 3 }])
  })

  test('ordem=menor_preco ordena pelo preço à vista', async () => {
    const { produtos, categorias } = await dados()

    const resultado = montarListaDeProdutos(produtos, categorias, {
      categoria: 'pneus-para-carros',
      ordem: 'menor_preco',
    })

    if (!resultado.ok) throw new Error('esperava sucesso')
    const valores = resultado.corpo.itens.map((item) => item.preco!.aVista.valor.centavos)
    expect(valores).toEqual([...valores].sort((a, b) => a - b))
  })

  test('ordem=melhor_avaliados ordena pela nota', async () => {
    const { produtos, categorias } = await dados()

    const resultado = montarListaDeProdutos(produtos, categorias, {
      categoria: 'pneus-para-carros',
      ordem: 'melhor_avaliados',
    })

    if (!resultado.ok) throw new Error('esperava sucesso')
    const notas = resultado.corpo.itens.map((item) => item.avaliacao!.nota)
    expect(notas).toEqual([...notas].sort((a, b) => b - a))
  })

  test('página além da última devolve itens: [] com os totais', async () => {
    const { produtos, categorias } = await dados()

    const resultado = montarListaDeProdutos(produtos, categorias, {
      categoria: 'pneus-para-carros',
      pagina: 99,
    })

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.corpo.itens).toHaveLength(0)
    expect(resultado.corpo.total).toBe(26)
    expect(resultado.corpo.totalPaginas).toBe(3)
  })

  test('vitrine=ofertas devolve os 8 da vitrine, sem facetas', async () => {
    const { produtos, categorias } = await dados()

    const resultado = montarListaDeProdutos(produtos, categorias, {
      vitrine: 'ofertas',
      aro: ['17'],
    })

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.corpo.itens).toHaveLength(8)
    expect(resultado.corpo.total).toBe(8)
    expect(resultado.corpo.facetas).toEqual([])
  })

  test('categoria desconhecida é recusada', async () => {
    const { produtos, categorias } = await dados()

    const resultado = montarListaDeProdutos(produtos, categorias, { categoria: 'nao-existe' })

    expect(resultado.ok).toBe(false)
  })

  test('a resposta valida no ListaDeProdutosSchema', async () => {
    const { produtos, categorias } = await dados()

    const resultado = montarListaDeProdutos(produtos, categorias, {
      categoria: 'pneus-para-carros',
    })

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(ListaDeProdutosSchema.safeParse(resultado.corpo).success).toBe(true)
  })
})

describe('encontrarCategoria', () => {
  test('as quatro categorias de verdade são encontradas pelo slug', async () => {
    const { categorias } = await dados()

    for (const slug of ['pneus-para-carros', 'carros-aro-17', '225-45-r17', 'hankook']) {
      expect(encontrarCategoria(categorias, slug)).toBeDefined()
    }
  })

  test('T-1504: toda marca da navegação tem categoria do tipo marca, válida no contrato', async () => {
    const { produtos, categorias } = await dados()
    const { marcas } = (await lerFixtureJson('navegacao')) as { marcas: { slug: string }[] }

    for (const { slug } of marcas) {
      const categoria = encontrarCategoria(categorias, slug)
      expect(categoria?.tipo, slug).toBe('marca')
      expect(CategoriaSchema.safeParse(categoria).success, slug).toBe(true)
      expect(montarListaDeProdutos(produtos, categorias, { categoria: slug }).ok, slug).toBe(true)
    }
  })

  test('slug desconhecido devolve undefined', async () => {
    const { categorias } = await dados()

    expect(encontrarCategoria(categorias, 'nao-existe')).toBeUndefined()
  })
})

// T-0806/T-0814 · REQ-08-03: o seletor do Comparar pede `/produtos` sem categoria, com
// `medida`, `marca`, `preco` e `porPagina=48`.
describe('montarListaDeProdutos: o seletor do Comparar', () => {
  test('as faixas de preço são as de _base/facetas-fixas.json', async () => {
    const fixas = (await lerFixtureJson('_base/facetas-fixas')) as {
      preco: { rotulo: string; min?: number; max?: number }[]
    }

    expect(FAIXAS_DE_PRECO.map((faixa) => faixa.rotulo)).toEqual(fixas.preco.map((f) => f.rotulo))
    expect(FAIXAS_DE_PRECO.map((faixa) => [faixa.min, faixa.max])).toEqual(
      fixas.preco.map((f) => [f.min ?? 0, f.max ?? 99999]),
    )
  })

  test('?medida=225/45 R17&porPagina=48, sem categoria, devolve os 6 pneus dessa medida', async () => {
    const { produtos, categorias } = await dados()

    const resultado = montarListaDeProdutos(produtos, categorias, {
      medida: ['225/45 R17'],
      porPagina: 48,
    })

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.corpo.total).toBe(6)
    expect(resultado.corpo.porPagina).toBe(48)
    expect(resultado.corpo.itens.map((item) => item.id).sort()).toEqual(
      ['2216', '3026', '3084', '3343', '4223', '4817'].sort(),
    )
  })

  test('?disponibilidade=em_estoque tira da lista e das contagens o que não tem estoque', async () => {
    const { produtos, categorias } = await dados()
    const semEstoque = produtos.map((produto) =>
      produto.id === '3084' ? { ...produto, disponibilidade: 'sem_estoque' } : produto,
    )

    const todos = montarListaDeProdutos(semEstoque, categorias, { medida: ['225/45 R17'] })
    const comEstoque = montarListaDeProdutos(semEstoque, categorias, {
      medida: ['225/45 R17'],
      disponibilidade: ['em_estoque'],
    })

    if (!todos.ok || !comEstoque.ok) throw new Error('esperava sucesso')
    expect(todos.corpo.itens.map((item) => item.id)).toContain('3084')
    expect(comEstoque.corpo.itens.map((item) => item.id)).not.toContain('3084')
    expect(comEstoque.corpo.total).toBe(todos.corpo.total - 1)
    const marca = (corpo: typeof todos.corpo) =>
      corpo.facetas
        .find((faceta) => faceta.chave === 'marca')!
        .opcoes.find((o) => o.valor === 'hankook')
    expect(marca(todos.corpo)?.total).toBe(1)
    expect(marca(comEstoque.corpo)).toBeUndefined()
  })

  test('a faceta "Preço à vista" vem depois de Marca, com as faixas "min-max" e a contagem', async () => {
    const { produtos, categorias } = await dados()

    const resultado = montarListaDeProdutos(produtos, categorias, { medida: ['225/45 R17'] })

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.corpo.facetas.map((faceta) => faceta.chave)).toEqual([
      'aro',
      'medida',
      'marca',
      'preco',
      'runflat',
      'terreno',
      'desenho',
    ])
    const preco = resultado.corpo.facetas.find((faceta) => faceta.chave === 'preco')!
    expect(preco.rotulo).toBe('Preço à vista')
    expect(preco.opcoes).toEqual([
      { valor: '0-450', rotulo: 'Até R$ 450', total: 2 },
      { valor: '450-550', rotulo: 'R$ 450 a R$ 550', total: 4 },
    ])
  })

  test('?preco=0-450 na medida 225/45 R17 devolve só o Fortune (R$ 401,85) e o Firestone (R$ 445,55)', async () => {
    const { produtos, categorias } = await dados()

    const resultado = montarListaDeProdutos(produtos, categorias, {
      medida: ['225/45 R17'],
      preco: ['0-450'],
      porPagina: 48,
    })

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.corpo.itens.map((item) => item.id).sort()).toEqual(['3343', '4223'])
    // A contagem da própria faceta ignora o filtro de preço; as outras o consideram.
    const preco = resultado.corpo.facetas.find((faceta) => faceta.chave === 'preco')!
    expect(preco.opcoes.map((opcao) => opcao.total)).toEqual([2, 4])
    const marca = resultado.corpo.facetas.find((faceta) => faceta.chave === 'marca')!
    expect(marca.opcoes.map((opcao) => opcao.valor)).toEqual(['firestone', 'fortune'])
  })

  test('faixa malformada não casa com nenhum pneu', async () => {
    const { produtos, categorias } = await dados()

    const resultado = montarListaDeProdutos(produtos, categorias, { preco: ['barato'] })

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.corpo.total).toBe(0)
  })

  test('?marca=hankook na medida 225/45 R17 devolve só o 3084', async () => {
    const { produtos, categorias } = await dados()

    const resultado = montarListaDeProdutos(produtos, categorias, {
      medida: ['225/45 R17'],
      marca: ['hankook'],
      porPagina: 48,
    })

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.corpo.itens.map((item) => item.id)).toEqual(['3084'])
    expect(ListaDeProdutosSchema.safeParse(resultado.corpo).success).toBe(true)
  })
})
