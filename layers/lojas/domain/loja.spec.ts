import { HtmlSeguro, Imagem } from '#layers/shared'
import { describe, expect, test } from 'vitest'
import { criarBannerLoja, type BannerLoja, type DestinoDoBanner } from './banner-loja'
import { dadosDeCuritiba, umaLoja } from './__fabricas__/loja'
import type { GrupoDeMarcas } from './grupo-de-marcas'
import { Loja } from './loja'

// T-1203 · REQ-12-10, REQ-12-11, REQ-12-14, REQ-12-19 (docs/domain/lojas.md): a `Loja` decide a
// abertura, o agendamento, a vitrine, o destino dos banners e o fechamento. A fábrica espelha
// `loja-curitiba.json` (3 banners, 4 produtos, 6 grupos de marcas, texto de apoio e 4 perguntas).

function umaImagem(alt: string): Imagem {
  const resultado = Imagem.de({
    src: '/img/lojas/curitiba/banner-1.webp',
    largura: 1600,
    altura: 250,
    alt,
  })
  if (!resultado.ok) throw new Error('imagem de prova inválida')
  return resultado.valor
}

function umBanner(destino: DestinoDoBanner): BannerLoja {
  const resultado = criarBannerLoja({ imagem: umaImagem('Promoção da loja'), destino })
  if (!resultado.ok) throw new Error(resultado.erro.motivo)
  return resultado.valor
}

describe('Loja', () => {
  test('abertura() é banners_e_introducao com 3 banners e hero com a lista vazia', () => {
    expect(umaLoja().banners).toHaveLength(3)
    expect(umaLoja().abertura()).toBe('banners_e_introducao')
    expect(umaLoja({ banners: [] }).abertura()).toBe('hero')
  })

  test('temAgendamento() é verdadeiro com a URL de agendamento e falso sem ela', () => {
    const comAgendamento = umaLoja({
      agendamentoUrl: 'https://www.tireshop.com.br/Lojas/NovoHamburgo/Agendamento',
    })

    expect(comAgendamento.temAgendamento()).toBe(true)
    expect(umaLoja({ agendamentoUrl: undefined }).temAgendamento()).toBe(false)
  })

  test('temVitrine() é verdadeiro com 4 produtos e falso com a lista vazia', () => {
    expect(umaLoja().vitrine).toHaveLength(4)
    expect(umaLoja().temVitrine()).toBe(true)
    expect(umaLoja({ vitrine: [] }).temVitrine()).toBe(false)
  })

  test('destinoDoBanner: mapa, WhatsApp principal, orçamento e a URL do banner', () => {
    const loja = umaLoja()

    expect(loja.destinoDoBanner(umBanner({ tipo: 'mapa' }))).toBe('https://goo.gl/maps/JVwDw5Xw4fx')
    expect(loja.destinoDoBanner(umBanner({ tipo: 'whatsapp' }))).toBe('https://wa.me/5541984816579')
    expect(loja.destinoDoBanner(umBanner({ tipo: 'orcamento' }))).toBe(
      'https://www.tireshop.com.br/Lojas/Curitiba/Orcamento',
    )
    expect(
      loja.destinoDoBanner(umBanner({ tipo: 'url', url: 'https://www.tireshop.com.br/yokohama' })),
    ).toBe('https://www.tireshop.com.br/yokohama')
  })

  test('banner com alt vazio é recusado na criação', () => {
    for (const alt of ['', '   ']) {
      expect(criarBannerLoja({ imagem: umaImagem(alt), destino: { tipo: 'mapa' } })).toMatchObject({
        ok: false,
        erro: { tipo: 'ValorDeLojaInvalido' },
      })
    }
  })

  test('banner que leva a uma URL vazia é recusado; a arte de celular é opcional', () => {
    expect(
      criarBannerLoja({ imagem: umaImagem('Promoção'), destino: { tipo: 'url', url: ' ' } }),
    ).toMatchObject({ ok: false })

    const celular = umaImagem('Promoção')
    const resultado = criarBannerLoja({
      imagem: umaImagem('Promoção'),
      imagemCelular: celular,
      destino: { tipo: 'whatsapp' },
    })
    expect(resultado.ok && resultado.valor.imagemCelular).toBe(celular)
  })

  test('gruposDeMarcas() usa a regra da T-1202: ordem fixa, sem grupo vazio, Pneus primeiro', () => {
    const [pneus, ...resto] = dadosDeCuritiba().marcas
    const vazio: GrupoDeMarcas = { grupo: 'filtros', rotulo: 'Filtros', marcas: [] }
    const loja = umaLoja({ marcas: [...resto, vazio, pneus!].reverse() })

    expect(loja.gruposDeMarcas().map((grupo) => [grupo.grupo, grupo.marcas.length])).toEqual([
      ['pneus', 5],
      ['freios', 14],
      ['suspensao', 7],
      ['filtros', 6],
      ['oleo', 1],
      ['outras', 8],
    ])
    expect(loja.grupoInicialDeMarcas()).toBe('pneus')
  })

  test('fechamento() é texto com texto de apoio, faq só com perguntas e nada sem os dois', () => {
    expect(umaLoja().fechamento()).toBe('texto')
    expect(umaLoja({ textoApoio: undefined }).fechamento()).toBe('faq')
    expect(umaLoja({ textoApoio: undefined, faq: [] }).fechamento()).toBe('nada')
  })

  test('duas lojas com o mesmo slug são a mesma loja', () => {
    expect(umaLoja().igual(umaLoja({ apresentacao: 'Outra frase' }))).toBe(true)
    expect(umaLoja().igual(umaLoja({ slug: 'joinville' }))).toBe(false)
  })

  test('umaLoja() cria uma válida e aceita sobrescritas', () => {
    const loja = umaLoja({ cidade: 'Joinville' })

    expect(loja.slug).toBe('curitiba')
    expect(loja.cidade).toBe('Joinville')
    expect(loja.whatsappPrincipal()).toBe('5541984816579')
    expect(loja.linkWhatsapp('Oi')).toBe('https://wa.me/5541984816579?text=Oi')
  })

  test('Loja.criar recusa slug fora do formato e orçamento vazio', () => {
    expect(Loja.criar({ ...dadosDeCuritiba(), slug: 'Curitiba PR' })).toMatchObject({
      ok: false,
      erro: { tipo: 'ValorDeLojaInvalido' },
    })
    expect(Loja.criar({ ...dadosDeCuritiba(), orcamentoUrl: '' })).toMatchObject({ ok: false })
  })

  test('é imutável, e de(paraDados()) devolve a mesma loja (caminho do payload)', () => {
    const loja = umaLoja()
    const devolvida = Loja.de(loja.paraDados())

    expect(Object.isFrozen(loja)).toBe(true)
    expect(Object.isFrozen(loja.banners)).toBe(true)
    expect(devolvida.paraDados()).toEqual(loja.paraDados())
    expect(devolvida.textoApoio?.html).toBeInstanceOf(HtmlSeguro)
  })
})
