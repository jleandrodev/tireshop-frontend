import { describe, expect, test } from 'vitest'
import { redirecionamentoLegado } from './legado'

// T-1502 · REQ-15-05 (RF-23, ADR 0008): as URLs de marca do site atual levam à página da marca.

const MARCAS_DE_PRODUCAO: readonly [url: string, slug: string][] = [
  ['/3/36/Alliance', 'alliance'],
  ['/3/39/Apollo', 'apollo'],
  ['/3/37/Barum-by-Continental', 'barum'],
  ['/3/29/Bridgestone', 'bridgestone'],
  ['/3/25/Continental', 'continental'],
  ['/3/40/Cooper', 'cooper'],
  ['/3/32/Firestone', 'firestone'],
  ['/3/34/Fortune', 'fortune'],
  ['/3/41/Galaxy', 'galaxy'],
  ['/3/35/General-Tire', 'general-tire'],
  ['/3/43/Goodyear', 'goodyear'],
  ['/3/22/Hankook', 'hankook'],
  ['/3/38/Nexen', 'nexen'],
  ['/3/13/Pirelli', 'pirelli'],
  ['/3/33/Prinx', 'prinx'],
  ['/3/45/Vredestein', 'vredestein'],
  ['/3/1/Yokohama', 'yokohama'],
]

describe('redirecionamentoLegado: marcas', () => {
  test.each(MARCAS_DE_PRODUCAO)('%s leva a /c/%s', (url, slug) => {
    expect(redirecionamentoLegado(url)).toBe(`/c/${slug}`)
  })

  test('vale o id: nome em outra caixa e barra no fim levam ao mesmo lugar', () => {
    expect(redirecionamentoLegado('/3/22/HANKOOK/')).toBe('/c/hankook')
  })

  test('a consulta (campanha) segue junto', () => {
    expect(redirecionamentoLegado('/3/13/Pirelli?utm_source=x&gclid=y')).toBe(
      '/c/pirelli?utm_source=x&gclid=y',
    )
  })

  test.each([
    '/3/47/Constellation',
    '/3/999/Qualquer',
    '/0/5/Pneus-Pick-ups-e-SUVs',
    '/3/22',
    '/c/hankook',
    '/3016/Pneu-Yokohama',
    '/',
  ])('%s não é redirecionado', (url) => {
    expect(redirecionamentoLegado(url)).toBeNull()
  })
})

// T-1623 · REQ-16-07 (RF-27): as URLs do blog atual valem no endereço novo, em minúsculas.
describe('redirecionamentoLegado: blog', () => {
  test.each([
    ['/Blog', '/blog'],
    ['/Blog/', '/blog'],
    ['/Blog/pneu-ressecado', '/blog/pneu-ressecado'],
    ['/Blog/Categoria/pneus', '/blog/categoria/pneus'],
    ['/Blog/Categoria', '/blog'],
    ['/autor/tireshop', '/blog/autor/tireshop'],
  ])('%s leva a %s', (url, destino) => {
    expect(redirecionamentoLegado(url)).toBe(destino)
  })

  test.each([
    ['/Blog?pg=3', '/blog?pagina=3'],
    ['/Blog?pg=1', '/blog'],
    ['/Blog/Categoria/pneus?pg=2&utm_source=x', '/blog/categoria/pneus?pagina=2&utm_source=x'],
    ['/Blog/pneu-ressecado?utm_source=x&gclid=y', '/blog/pneu-ressecado?utm_source=x&gclid=y'],
  ])('%s leva a %s: a página muda de nome e a campanha segue', (url, destino) => {
    expect(redirecionamentoLegado(url)).toBe(destino)
  })

  // Três artigos de produção têm slug fora do formato do contrato (D18).
  test.each([
    ['/Blog/direcao_defensiva', '/blog/direcao-defensiva'],
    [
      '/Blog/icenciament--saiba-quando-fazer-valor-e-mais',
      '/blog/icenciament-saiba-quando-fazer-valor-e-mais',
    ],
  ])('%s leva ao slug no formato do contrato', (url, destino) => {
    expect(redirecionamentoLegado(url)).toBe(destino)
  })

  // Sem isso o 301 apontaria para a própria URL, em laço.
  test.each([
    '/blog',
    '/blog?pagina=2',
    '/blog/pneu-ressecado',
    '/blog/categoria/pneus',
    '/blog/autor/tireshop',
    '/Blogger',
    '/autor',
  ])('%s não é redirecionado', (url) => {
    expect(redirecionamentoLegado(url)).toBeNull()
  })
})
