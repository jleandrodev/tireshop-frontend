import { describe, expect, test } from 'vitest'
import { umProduto, umProdutoSemEstoque } from '../domain/__fabricas__/produto'
import { metadadosDoProduto, type ProductJsonLd } from './metadados-do-produto'

// T-0430 · REQ-04-23 (ADR 0011): título, descrição, canônica e os JSON-LD do produto.

const ORIGEM = 'https://www.tireshop.com.br'

function blocos(produto = umProduto()) {
  const [product, breadcrumb] = metadadosDoProduto(produto, ORIGEM).jsonLd as [
    ProductJsonLd,
    { itemListElement: { name: string; item?: string; position: number }[] },
  ]
  return { product, breadcrumb }
}

describe('metadadosDoProduto', () => {
  test('título e descrição vêm de seo do produto', () => {
    const produto = umProduto()
    const metadados = metadadosDoProduto(produto, ORIGEM)

    expect(metadados.titulo).toBe(produto.seo.titulo)
    expect(metadados.descricao).toBe(produto.seo.descricao)
    expect(metadados.robots).toBe('index, follow')
  })

  test('a canônica é a rota do produto com o slug oficial (mesmo aberta sem slug)', () => {
    const produto = umProduto()

    expect(metadadosDoProduto(produto, ORIGEM).canonica).toBe(`${ORIGEM}/p/3084/${produto.slug}`)
  })

  test('gera Product com name, sku "3084", gtin13 "8808563325293", brand "Hankook" e a imagem de 640 px', () => {
    const { product } = blocos()

    expect(product).toMatchObject({
      '@type': 'Product',
      sku: '3084',
      gtin13: '8808563325293',
      brand: { '@type': 'Brand', name: 'Hankook' },
      image: `${ORIGEM}/img/produtos/3084-640.webp`,
    })
    expect(product.name).toContain('Ventus Prime 2 K115')
  })

  test('sem EAN, o Product sai sem gtin13', () => {
    const { product } = blocos(umProduto({ ean: undefined }))

    expect('gtin13' in product).toBe(false)
  })

  test('em estoque: offers com price "502.55", priceCurrency "BRL" e InStock', () => {
    const { product } = blocos()

    expect(product.offers).toMatchObject({
      price: '502.55',
      priceCurrency: 'BRL',
      availability: 'https://schema.org/InStock',
    })
  })

  test('sem estoque: OutOfStock e nenhum price', () => {
    const { product } = blocos(umProdutoSemEstoque())

    expect(product.offers.availability).toBe('https://schema.org/OutOfStock')
    expect('price' in product.offers).toBe(false)
  })

  test('com avaliação: aggregateRating com 4.9 e 31; sem avaliação, o campo não existe', () => {
    expect(blocos().product.aggregateRating).toEqual({
      '@type': 'AggregateRating',
      ratingValue: 4.9,
      reviewCount: 31,
    })
    const semNota = blocos(umProduto({ nota: undefined, totalAvaliacoes: undefined })).product
    expect('aggregateRating' in semNota).toBe(false)
  })

  test('gera BreadcrumbList com Home e as migalhas até o produto (3 itens no 3084)', () => {
    const { breadcrumb } = blocos()

    expect(breadcrumb.itemListElement.map((item) => item.name)).toEqual([
      'Home',
      'Pneus para carros',
      'Aro 17',
    ])
    expect(breadcrumb.itemListElement[1]?.item).toBe(`${ORIGEM}/c/pneus-para-carros`)
  })

  test('item sem link entra sem "item"', () => {
    const { breadcrumb } = blocos(
      umProduto({
        migalhas: [
          { rotulo: 'Pneus para pick-ups e SUVs', href: null },
          { rotulo: 'Aro 18', href: null },
          { rotulo: 'Pneu', href: null },
        ],
      }),
    )

    expect(breadcrumb.itemListElement[1]).toEqual({
      '@type': 'ListItem',
      position: 2,
      name: 'Pneus para pick-ups e SUVs',
    })
  })

  test('o JSON-LD passa por JSON.stringify e JSON.parse sem perda', () => {
    const { jsonLd } = metadadosDoProduto(umProduto(), ORIGEM)

    expect(JSON.parse(JSON.stringify(jsonLd))).toEqual(jsonLd)
  })
})
