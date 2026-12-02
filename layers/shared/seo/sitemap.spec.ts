import { describe, expect, test } from 'vitest'
import { caminhoDeCategoria, urlsDoSitemap, xmlDoSitemap } from './sitemap'

// T-1303 · REQ-13-04: as peças puras do sitemap.

describe('caminhoDeCategoria', () => {
  test('refaz o caminho de uma categoria interna por rotas.categoria', () => {
    expect(caminhoDeCategoria('/c/pneus-para-carros')).toBe('/c/pneus-para-carros')
  })

  test('deixa de fora link externo, item sem href, âncora, parâmetro e o que não é categoria', () => {
    expect(caminhoDeCategoria('https://www.tireshop.com.br/Blog')).toBeUndefined()
    expect(caminhoDeCategoria(null)).toBeUndefined()
    expect(caminhoDeCategoria('/#marcas')).toBeUndefined()
    expect(caminhoDeCategoria('/c/pneus-para-carros?pagina=2')).toBeUndefined()
    expect(caminhoDeCategoria('/c/pneus-para-carros?ordem=menor-preco')).toBeUndefined()
    expect(caminhoDeCategoria('/lojas')).toBeUndefined()
  })
})

describe('urlsDoSitemap', () => {
  test('URLs absolutas a partir da origem do site, sem repetição', () => {
    expect(urlsDoSitemap('https://www.tireshop.com.br/', ['/', '/lojas', '/lojas'])).toEqual([
      'https://www.tireshop.com.br/',
      'https://www.tireshop.com.br/lojas',
    ])
  })

  test('caminho com parâmetro ou externo não entra', () => {
    expect(
      urlsDoSitemap('https://www.tireshop.com.br', ['/comparar?p=1,2', 'https://outro.com/x']),
    ).toEqual([])
  })
})

describe('xmlDoSitemap', () => {
  test('um urlset com um <url><loc> por URL, com & escapado', () => {
    const xml = xmlDoSitemap(['https://www.tireshop.com.br/', 'https://x.com/a&b'])

    expect(xml).toMatch(/^<\?xml version="1.0" encoding="UTF-8"\?>/)
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')
    expect(xml.match(/<url><loc>/g)).toHaveLength(2)
    expect(xml).toContain('<loc>https://x.com/a&amp;b</loc>')
  })
})
