import { describe, expect, test } from 'vitest'
import { ehIndexavel, origemDoSite, robotsDaPagina, textoDoRobotsTxt } from './robots'

// T-1302 · REQ-13-02 (ADR 0011): CA-13-02 — homologação não é indexada.

const SITE = 'https://www.tireshop.com.br'

describe('robotsDaPagina', () => {
  test('com indexavel: false, "index, follow" vira "noindex, nofollow"', () => {
    expect(robotsDaPagina('index, follow', { indexavel: false })).toBe('noindex, nofollow')
  })

  test('com indexavel: false, até o "noindex, follow" da listagem filtrada vira "noindex, nofollow"', () => {
    expect(robotsDaPagina('noindex, follow', { indexavel: false })).toBe('noindex, nofollow')
  })

  test('com indexavel: true, devolve o que a página pediu', () => {
    expect(robotsDaPagina('index, follow', { indexavel: true })).toBe('index, follow')
    expect(robotsDaPagina('noindex, follow', { indexavel: true })).toBe('noindex, follow')
  })
})

describe('ehIndexavel', () => {
  test('sem a variável definida, o padrão é não indexar', () => {
    expect(ehIndexavel(undefined)).toBe(false)
    expect(ehIndexavel('')).toBe(false)
  })

  test('só "true" (texto ou booleano) libera', () => {
    expect(ehIndexavel(true)).toBe(true)
    expect(ehIndexavel('true')).toBe(true)
    expect(ehIndexavel('false')).toBe(false)
    expect(ehIndexavel(false)).toBe(false)
    expect(ehIndexavel('1')).toBe(false)
  })
})

describe('textoDoRobotsTxt', () => {
  test('com indexavel: false, bloqueia tudo', () => {
    const texto = textoDoRobotsTxt({ indexavel: false, siteUrl: SITE })

    expect(texto).toContain('User-agent: *')
    expect(texto).toMatch(/^Disallow: \/$/m)
    expect(texto).not.toContain('Sitemap:')
  })

  test('com indexavel: true, libera tudo, bloqueia /api/ e aponta o sitemap', () => {
    const texto = textoDoRobotsTxt({ indexavel: true, siteUrl: SITE })

    expect(texto).toContain('User-agent: *')
    expect(texto).toMatch(/^Allow: \/$/m)
    expect(texto).toMatch(/^Disallow: \/api\/$/m)
    expect(texto).not.toMatch(/^Disallow: \/$/m)
    expect(texto).toContain('Sitemap: https://www.tireshop.com.br/sitemap.xml')
  })

  test('a URL do site com barra no fim não dobra a barra', () => {
    expect(textoDoRobotsTxt({ indexavel: true, siteUrl: `${SITE}/` })).toContain(
      'Sitemap: https://www.tireshop.com.br/sitemap.xml',
    )
  })
})

describe('origemDoSite', () => {
  test('tira caminho e barra do fim', () => {
    expect(origemDoSite('https://www.tireshop.com.br/')).toBe(SITE)
    expect(origemDoSite('http://localhost:3000')).toBe('http://localhost:3000')
  })
})
