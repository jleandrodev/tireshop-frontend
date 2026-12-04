import { expect, test, type APIRequestContext } from '@playwright/test'
import { doTipo, lerJsonLd, migalhasDaTela, type BlocoJsonLd } from './_json-ld'
import { PAGINAS_MODELO, type PaginaModelo } from './_paginas-modelo'

// T-1305 · REQ-13-03 (RNF-01, ADR 0011): CA-13-03 — cada tipo de página emite o JSON-LD da tabela
// da seção 4 da spec (escrita como dado em _paginas-modelo.ts), válido, no HTML do servidor.

const TIPOS_DE_PAGINA = [
  'Product',
  'BreadcrumbList',
  'FAQPage',
  'AutomotiveBusiness',
  'BlogPosting',
  'CollectionPage',
  'ProfilePage',
]

async function blocosDe(request: APIRequestContext, caminho: string) {
  const html = await (await request.get(caminho)).text()
  return { html, blocos: lerJsonLd(html) }
}

function porCaminho(prefixo: string): PaginaModelo {
  return PAGINAS_MODELO.find((p) => p.caminho.startsWith(prefixo))!
}

for (const pagina of PAGINAS_MODELO) {
  test(`${pagina.nome}: JSON-LD válido e com os tipos da tabela`, async ({ request }) => {
    const { blocos } = await blocosDe(request, pagina.caminho)
    const tipos = blocos.map((b) => b['@type'])

    for (const tipo of pagina.jsonLd.obrigatorios) expect(tipos).toContain(tipo)
    for (const tipo of tipos) {
      expect([...pagina.jsonLd.obrigatorios, ...pagina.jsonLd.permitidos]).toContain(tipo)
    }
    // Nenhuma página repete o mesmo @type de página (dois FAQPage, dois Product…).
    const dePagina = tipos.filter((t) => TIPOS_DE_PAGINA.includes(t))
    expect(new Set(dePagina).size).toBe(dePagina.length)
  })
}

for (const pagina of PAGINAS_MODELO.filter((p) => p.status === 200)) {
  test(`${pagina.nome}: o BreadcrumbList repete as migalhas da tela, na mesma ordem`, async ({
    request,
  }) => {
    const { html, blocos } = await blocosDe(request, pagina.caminho)
    const tela = migalhasDaTela(html)
    const lista = doTipo(blocos, 'BreadcrumbList') as
      (BlocoJsonLd & { itemListElement: Array<{ name: string; position: number }> }) | undefined

    if (tela.length === 0) {
      expect(lista, 'BreadcrumbList sem migalhas na tela').toBeUndefined()
      return
    }
    expect(lista, 'migalhas na tela sem BreadcrumbList').toBeDefined()
    // As mesmas migalhas, na mesma ordem. O item da página atual pode ficar de fora: é a decisão do
    // produto (CA-04-12, 3 itens no 3084 — a página atual já é o `Product`), e o schema.org aceita
    // as duas formas.
    const nomes = lista!.itemListElement.map((i) => i.name)
    const esperado = nomes.length === tela.length - 1 ? tela.slice(0, -1) : tela
    expect(nomes).toEqual(esperado)
    expect(lista!.itemListElement.map((i) => i.position)).toEqual(nomes.map((_, i) => i + 1))
  })
}

test('CA-13-03: produto 3084 tem Product com name, image, brand e Offer com preço, BRL e InStock', async ({
  request,
}) => {
  const { blocos } = await blocosDe(request, porCaminho('/p/3084').caminho)
  const produto = doTipo(blocos, 'Product') as BlocoJsonLd & {
    name: string
    image: unknown
    brand: { name: string }
    offers: { '@type': string; price: unknown; priceCurrency: string; availability: string }
  }

  expect(produto.name).toContain('Hankook Ventus Prime 2')
  expect(produto.image).toBeTruthy()
  expect(produto.brand.name).toBe('Hankook')
  expect(produto.offers['@type']).toBe('Offer')
  expect(Number(produto.offers.price)).toBeGreaterThan(0)
  expect(produto.offers.priceCurrency).toBe('BRL')
  expect(produto.offers.availability).toMatch(/schema\.org\/InStock$/)
})

test('CA-13-03: produto 4360 tem Product com disponibilidade OutOfStock', async ({ request }) => {
  const { blocos } = await blocosDe(request, porCaminho('/p/4360').caminho)
  const produto = doTipo(blocos, 'Product') as BlocoJsonLd & { offers: { availability: string } }

  expect(produto.offers.availability).toMatch(/schema\.org\/OutOfStock$/)
})

test('CA-13-03: /lojas/curitiba tem AutomotiveBusiness com PostalAddress e telephone', async ({
  request,
}) => {
  const { blocos } = await blocosDe(request, '/lojas/curitiba')
  const loja = doTipo(blocos, 'AutomotiveBusiness') as BlocoJsonLd & {
    telephone: string
    address: { '@type': string; addressLocality: string }
  }

  expect(loja.address['@type']).toBe('PostalAddress')
  expect(loja.address.addressLocality).toBe('Curitiba')
  expect(loja.telephone).toMatch(/^\+55\d{10,11}$/)
})

test('CA-13-03: /ajuda/perguntas-frequentes tem FAQPage com 17 perguntas; /lojas, com 8', async ({
  request,
}) => {
  const faq = doTipo((await blocosDe(request, '/ajuda/perguntas-frequentes')).blocos, 'FAQPage') as
    (BlocoJsonLd & { mainEntity: unknown[] }) | undefined
  const hub = doTipo((await blocosDe(request, '/lojas')).blocos, 'FAQPage') as
    (BlocoJsonLd & { mainEntity: unknown[] }) | undefined

  expect(faq?.mainEntity).toHaveLength(17)
  expect(hub?.mainEntity).toHaveLength(8)
})

test('a página de loja não tem BreadcrumbList', async ({ request }) => {
  for (const pagina of PAGINAS_MODELO.filter((p) => p.tipo === 'loja')) {
    const { blocos } = await blocosDe(request, pagina.caminho)
    expect(doTipo(blocos, 'BreadcrumbList'), pagina.caminho).toBeUndefined()
  }
})
