import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { criarClienteHttp } from '../../layers/shared/http/cliente-http'
import { responderSitemap } from './sitemap.xml'

// T-1303 · REQ-13-04 (ADR 0011): CA-13-04 — o sitemap sai do `ClienteHttp` e dos schemas de
// verdade; só o `fetch` é falso, servindo as fixtures do contrato (a mesma resposta do mock).

const SITE = 'https://www.tireshop.com.br'
const raiz = join(import.meta.dirname, '..', '..')
const ARQUIVO_POR_CAMINHO: Record<string, string> = {
  '/navegacao': 'navegacao.json',
  '/politicas': 'politicas.json',
  '/lojas': 'lojas.json',
  '/blog/sitemap': 'blog-sitemap.json',
}

function fetchDasFixtures(falhar?: string): typeof fetch {
  return (async (entrada: RequestInfo | URL) => {
    const caminho = new URL(String(entrada)).pathname.replace(/^\/api/, '')
    const arquivo = ARQUIVO_POR_CAMINHO[caminho]
    if (!arquivo || caminho === falhar) return new Response(null, { status: 500 })
    const corpo = readFileSync(join(raiz, 'mocks', 'fixtures', arquivo), 'utf8')
    return new Response(corpo, { status: 200, headers: { 'content-type': 'application/json' } })
  }) as typeof fetch
}

async function sitemap(opcoes: { indexavel?: boolean; falhar?: string } = {}) {
  const cliente = criarClienteHttp({
    apiBase: 'http://api.exemplo/api',
    fetch: fetchDasFixtures(opcoes.falhar),
  })
  return responderSitemap({
    indexavel: opcoes.indexavel ?? true,
    siteUrl: SITE,
    api: cliente,
  })
}

function locs(xml: string): string[] {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!)
}

function lerFixture(nome: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(raiz, 'mocks', 'fixtures', nome), 'utf8'))
}

describe('sitemap.xml', () => {
  test('CA-13-04: responde um urlset válido', async () => {
    const resposta = await sitemap()

    expect(resposta.status).toBe(200)
    expect(resposta.corpo).toMatch(/^<\?xml version="1.0" encoding="UTF-8"\?>\n<urlset /)
    expect(resposta.corpo.trim()).toMatch(/<\/urlset>$/)
    expect(resposta.corpo.match(/<url>/g)?.length).toBe(resposta.corpo.match(/<\/url>/g)?.length)
  })

  test('tem a Home, /lojas, /sobre-nos, /comparar, as 5 lojas e as 8 políticas', async () => {
    const urls = locs((await sitemap()).corpo)
    const lojas = (lerFixture('lojas.json').lojas as Array<{ slug: string }>).map((l) => l.slug)
    const politicas = (lerFixture('politicas.json').itens as Array<{ slug: string }>).map(
      (p) => p.slug,
    )

    expect(lojas).toHaveLength(5)
    expect(politicas).toHaveLength(8)
    for (const caminho of [
      '/',
      '/lojas',
      '/sobre-nos',
      '/comparar',
      ...lojas.map((slug) => `/lojas/${slug}`),
      ...politicas.map((slug) => `/ajuda/${slug}`),
    ]) {
      expect(urls).toContain(`${SITE}${caminho}`)
    }
  })

  test('tem as categorias internas de /navegacao (departamentos, aros e marcas), sem repetição', async () => {
    const urls = locs((await sitemap()).corpo)
    const navegacao = lerFixture('navegacao.json') as {
      departamentos: Array<{ href: string | null; aros: Array<{ href: string | null }> }>
      marcas: Array<{ href: string | null }>
    }
    const internos = [
      ...navegacao.departamentos.flatMap((d) => [d.href, ...d.aros.map((a) => a.href)]),
      ...navegacao.marcas.map((m) => m.href),
    ].filter((href): href is string => Boolean(href?.startsWith('/c/')) && !href!.includes('?'))

    expect(internos.length).toBeGreaterThan(0)
    for (const href of internos) expect(urls).toContain(`${SITE}${href}`)
    expect(new Set(urls).size).toBe(urls.length)
  })

  // T-1625 · REQ-16-06 (RF-27): o que o blog publica vem de `GET /blog/sitemap`.
  test('tem /blog, /blog/autores e cada artigo, categoria e autor publicado', async () => {
    const urls = locs((await sitemap()).corpo)
    const itens = lerFixture('blog-sitemap.json').itens as Array<{ tipo: string; slug: string }>
    const caminho: Record<string, string> = {
      artigo: '/blog',
      categoria: '/blog/categoria',
      autor: '/blog/autor',
    }

    expect(new Set(itens.map((item) => item.tipo))).toEqual(
      new Set(['artigo', 'categoria', 'autor']),
    )
    for (const esperado of [
      '/blog',
      '/blog/autores',
      ...itens.map((item) => `${caminho[item.tipo]}/${item.slug}`),
    ]) {
      expect(urls).toContain(`${SITE}${esperado}`)
    }
  })

  test('toda URL é absoluta, no domínio do site', async () => {
    for (const url of locs((await sitemap()).corpo)) {
      expect(new URL(url).origin).toBe(SITE)
    }
  })

  test('sem URL com parâmetro, link externo, item sem href nem curitiba-sem-banners', async () => {
    const xml = locs((await sitemap()).corpo).join('\n')

    expect(xml).not.toContain('?')
    expect(xml).not.toContain('/Blog')
    expect(xml).not.toContain('null')
    expect(xml).not.toContain('curitiba-sem-banners')
    expect(xml).not.toContain('/#')
  })

  // T-2105 · REQ-21-06: a landing page de exemplo (`indexavel: false`) fica fora do sitemap.
  test('não tem landing page (/lp/...)', async () => {
    expect(locs((await sitemap()).corpo).filter((url) => url.includes('/lp/'))).toEqual([])
  })

  test('com indexavel: false, responde 404', async () => {
    expect((await sitemap({ indexavel: false })).status).toBe(404)
  })

  test.each(['/navegacao', '/politicas', '/lojas', '/blog/sitemap'])(
    'se %s falhar, responde 503, e não um sitemap pela metade',
    async (caminho) => {
      const resposta = await sitemap({ falhar: caminho })

      expect(resposta.status).toBe(503)
      expect(resposta.corpo).not.toContain('<urlset')
    },
  )
})
