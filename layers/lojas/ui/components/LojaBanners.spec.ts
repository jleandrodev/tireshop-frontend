import { mountSuspended } from '@nuxt/test-utils/runtime'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { Imagem } from '#layers/shared'
import { criarBannerLoja, type BannerLoja } from '../../domain/banner-loja'
import { umaLoja } from '../../domain/__fabricas__/loja'
import LojaBanners from './LojaBanners.vue'

// T-1218 · REQ-12-11: as promoções da loja em carrossel, só por ação do usuário.

function montar(loja = umaLoja()) {
  return mountSuspended(LojaBanners, { props: { loja } })
}

function umaImagem(src: string, largura: number, altura: number): Imagem {
  const resultado = Imagem.de({ src, largura, altura, alt: 'Promoção de prova' })
  if (!resultado.ok) throw new Error('imagem de prova inválida')
  return resultado.valor
}

function umBanner(comCelular: boolean): BannerLoja {
  const resultado = criarBannerLoja({
    imagem: umaImagem('/img/lojas/curitiba/banner-1.webp', 1600, 250),
    imagemCelular: comCelular
      ? umaImagem('/img/lojas/curitiba/banner-1-celular.webp', 800, 400)
      : undefined,
    destino: { tipo: 'orcamento' },
  })
  if (!resultado.ok) throw new Error('banner de prova inválido')
  return resultado.valor
}

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('LojaBanners', () => {
  test('com os 3 banners de Curitiba, renderiza 3 slides, cada um um grupo "N de 3"', async () => {
    const wrapper = await montar()

    const slides = wrapper.findAll('.ts-banner__slide')
    expect(slides).toHaveLength(3)
    for (const [indice, slide] of slides.entries()) {
      expect(slide.attributes('role')).toBe('group')
      expect(slide.attributes('aria-label')).toBe(`${indice + 1} de 3`)
    }
  })

  test('a região é um carrossel com o nome "Promoções da loja", na faixa', async () => {
    const wrapper = await montar()

    const regiao = wrapper.find('section')
    expect(regiao.attributes('aria-roledescription')).toBe('carrossel')
    expect(regiao.attributes('aria-label')).toBe('Promoções da loja')
    expect(regiao.classes()).toEqual(['ts-banner', 'ts-banner--faixa'])
  })

  test('o primeiro banner tem 1600×250, o texto no alt e prioridade; os outros são lazy', async () => {
    const wrapper = await montar()

    const [primeira, ...outras] = wrapper.findAll('.ts-banner__slide img')
    expect(primeira!.attributes('width')).toBe('1600')
    expect(primeira!.attributes('height')).toBe('250')
    expect(primeira!.attributes('alt')).toBe(
      'Seja bem-vindo à TireShop Curitiba. Fone (41) 3333-1777. Rua Westphalen, 2880',
    )
    expect(primeira!.attributes('fetchpriority')).toBe('high')
    expect(primeira!.attributes('loading')).toBeUndefined()
    for (const outra of outras) expect(outra.attributes('loading')).toBe('lazy')
  })

  test('o primeiro banner leva ao mapa; o segundo, ao WhatsApp da loja', async () => {
    const wrapper = await montar()

    const links = wrapper.findAll('.ts-banner__slide a')
    expect(links[0]!.attributes('href')).toBe('https://goo.gl/maps/JVwDw5Xw4fx')
    expect(links[1]!.attributes('href')).toBe('https://wa.me/5541984816579')
  })

  test('com imagemCelular, usa picture com a arte de 800×400 abaixo de 900 px; sem ela, só a de computador', async () => {
    const comCelular = await montar(umaLoja({ banners: [umBanner(true), umBanner(false)] }))

    const [primeiro, segundo] = comCelular.findAll('.ts-banner__slide picture')
    const fonte = primeiro!.get('source')
    expect(fonte.attributes('media')).toBe('(max-width: 899px)')
    expect(fonte.attributes('srcset')).toBe('/img/lojas/curitiba/banner-1-celular.webp')
    expect(fonte.attributes('width')).toBe('800')
    expect(fonte.attributes('height')).toBe('400')
    expect(segundo!.find('source').exists()).toBe(false)
    expect(segundo!.get('img').attributes('src')).toBe('/img/lojas/curitiba/banner-1.webp')
  })

  test('setas "Promoção anterior"/"Próxima promoção" e pontos "Ver promoção N"; com um banner só, nenhum', async () => {
    const varios = await montar()
    expect(varios.find('button[aria-label="Promoção anterior"]').exists()).toBe(true)
    expect(varios.find('button[aria-label="Próxima promoção"]').exists()).toBe(true)
    expect(varios.findAll('.ts-banner__ponto').map((p) => p.attributes('aria-label'))).toEqual([
      'Ver promoção 1',
      'Ver promoção 2',
      'Ver promoção 3',
    ])

    const um = await montar(umaLoja({ banners: [umBanner(false)] }))
    expect(um.find('.ts-banner__seta').exists()).toBe(false)
    expect(um.find('.ts-banner__ponto').exists()).toBe(false)
  })

  test('com temporizadores falsos, 10 segundos se passam e o slide não muda', async () => {
    vi.useFakeTimers()
    const wrapper = await montar()

    await vi.advanceTimersByTimeAsync(10_000)

    expect(wrapper.findAll('.ts-banner__ponto')[0]!.attributes('aria-current')).toBe('true')
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled()
  })

  test('sem banners, não renderiza nada', async () => {
    const wrapper = await montar(umaLoja({ banners: [] }))

    expect(wrapper.find('section').exists()).toBe(false)
  })
})
