import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { HtmlSeguro, Imagem } from '#layers/shared'
import { paraPaginaInicial } from './pagina-inicial.mapper'
import { PaginaInicialSchema } from './pagina-inicial.schema'

// T-0903 · REQ-09-01, REQ-09-12, REQ-09-13, REQ-09-17 (ADR 0004): `home.json` vira
// `PaginaInicial`; o DTO não sai de adapters/.

const raiz = join(import.meta.dirname, '..', '..', '..', '..')
const bruto = readFileSync(join(raiz, 'mocks', 'fixtures', 'home.json'), 'utf8')

type HomeBruta = {
  banners: Array<Record<string, unknown>>
  blog: Array<Record<string, unknown>>
  textoApoio?: { titulo: string; html: string }
  faq: Array<{ pergunta: string; respostaHtml: string }>
}

function fixture(): HomeBruta {
  return JSON.parse(bruto) as HomeBruta
}

function mapear(dado: unknown = fixture()) {
  const resultado = paraPaginaInicial(PaginaInicialSchema.parse(dado))
  if (!resultado.ok) throw new Error('esperava sucesso: ' + JSON.stringify(resultado.erro))
  return resultado.valor
}

describe('PaginaInicialSchema', () => {
  test('home.json valida no schema', () => {
    expect(PaginaInicialSchema.safeParse(fixture()).success).toBe(true)
  })

  test('mais de 3 banners são recusados, com o caminho do campo', () => {
    const home = fixture()
    home.banners = [...home.banners, home.banners[0]!]

    const resultado = PaginaInicialSchema.safeParse(home)

    if (resultado.success) throw new Error('esperava falha')
    expect(resultado.error.issues[0]?.path).toEqual(['banners'])
  })

  test('falta de textoApoio é recusada, com o caminho do campo', () => {
    const home = fixture()
    delete home.textoApoio

    const resultado = PaginaInicialSchema.safeParse(home)

    if (resultado.success) throw new Error('esperava falha')
    expect(resultado.error.issues[0]?.path).toEqual(['textoApoio'])
  })

  test('o href do artigo é um caminho do site ou uma URL http: o resto é recusado', () => {
    const home = fixture()
    home.blog[0]!.href = 'blog/pneu-ressecado'

    const resultado = PaginaInicialSchema.safeParse(home)

    if (resultado.success) throw new Error('esperava falha')
    expect(resultado.error.issues[0]?.path).toEqual(['blog', 0, 'href'])
  })

  test('a data do artigo precisa ser uma data de verdade', () => {
    const home = fixture()
    home.blog[0]!.data = '2026-13-40'

    const resultado = PaginaInicialSchema.safeParse(home)

    if (resultado.success) throw new Error('esperava falha')
    expect(resultado.error.issues[0]?.path).toEqual(['blog', 0, 'data'])
  })
})

describe('paraPaginaInicial', () => {
  test('vira PaginaInicial com 3 banners, 4 benefícios, 2 opções de entrega, 4 itens de segurança, 3 artigos e 6 perguntas', () => {
    const pagina = mapear()

    expect(pagina.banners).toHaveLength(3)
    expect(pagina.beneficios).toHaveLength(4)
    expect(pagina.entrega).toHaveLength(2)
    expect(pagina.seguranca).toHaveLength(4)
    expect(pagina.blog).toHaveLength(3)
    expect(pagina.faq).toHaveLength(6)
    expect(pagina.seo.titulo).toBe(
      'TireShop: pneus novos com nota fiscal e garantia, em até 12x sem juros',
    )
  })

  test('cada banner traz as duas artes: computador de 1440×320 e celular de 390×290', () => {
    for (const banner of mapear().banners) {
      expect(banner.imagens.computador).toBeInstanceOf(Imagem)
      expect([banner.imagens.computador.largura, banner.imagens.computador.altura]).toEqual([
        1440, 320,
      ])
      expect([banner.imagens.celular.largura, banner.imagens.celular.altura]).toEqual([390, 290])
    }
    expect(mapear().banners[0]?.imagens.computador.alt).toBe(
      'Ofertas em pneus aro 17 a 22. Pneus para carros, SUVs e pick-ups com preço de promoção.',
    )
  })

  test('banner com href: null vira banner sem link', () => {
    const home = fixture()
    home.banners[1]!.href = null

    expect(mapear(home).banners[1]?.href).toBeNull()
  })

  test('textoApoio.html e faq[].respostaHtml viram HtmlSeguro', () => {
    const pagina = mapear()

    expect(pagina.textoApoio.titulo).toBe(
      'Loja de pneus TireShop: referência em confiança e variedade desde 2001',
    )
    expect(pagina.textoApoio.html).toBeInstanceOf(HtmlSeguro)
    expect(pagina.faq[0]?.resposta).toBeInstanceOf(HtmlSeguro)
    expect(pagina.faq[0]?.pergunta).toBe(
      'Quais são os diferenciais da TireShop no mercado de pneus online?',
    )
  })

  test('<script> no texto de apoio é recusado, com o caminho do campo', () => {
    const home = fixture()
    home.textoApoio!.html = '<p>oi</p><script>alert(1)</script>'

    const resultado = paraPaginaInicial(PaginaInicialSchema.parse(home))

    expect(resultado).toMatchObject({
      ok: false,
      erro: { tipo: 'ErroDeContrato', endpoint: 'GET /home', caminho: 'textoApoio.html' },
    })
  })

  test('<script> numa resposta é recusado, com o caminho do campo', () => {
    const home = fixture()
    home.faq[2]!.respostaHtml = '<script>alert(1)</script>'

    const resultado = paraPaginaInicial(PaginaInicialSchema.parse(home))

    expect(resultado).toMatchObject({
      ok: false,
      erro: { tipo: 'ErroDeContrato', caminho: 'faq.2.respostaHtml' },
    })
  })

  test('a data do artigo ("2026-09-08") fica como data, e o href é o do blog do site', () => {
    const [artigo] = mapear().blog

    expect(artigo?.data).toBe('2026-09-08')
    expect(artigo?.href).toBe('/blog/pneu-ressecado')
    expect(artigo?.imagem.alt).toBe('')
  })
})
