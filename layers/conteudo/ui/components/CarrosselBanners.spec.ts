import { mountSuspended } from '@nuxt/test-utils/runtime'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { criarMedidorFalso, SIMBOLO_MEDIDOR } from '#layers/shared'
import { osBannersDaHome } from '../../domain/__fabricas__/pagina-inicial'
import CarrosselBanners from './CarrosselBanners.vue'

// T-0907 · REQ-09-01, REQ-09-02, REQ-09-18: as campanhas só trocam quando o usuário pede.

function montar(banners = osBannersDaHome()) {
  return mountSuspended(CarrosselBanners, { props: { banners } })
}

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('CarrosselBanners', () => {
  test('renderiza 3 slides, cada um com role="group", aria-roledescription="slide" e o rótulo "1 de 3"', async () => {
    const wrapper = await montar()

    const slides = wrapper.findAll('.ts-banner__slide')
    expect(slides).toHaveLength(3)
    for (const [indice, slide] of slides.entries()) {
      expect(slide.attributes('role')).toBe('group')
      expect(slide.attributes('aria-roledescription')).toBe('slide')
      expect(slide.attributes('aria-label')).toBe(`${indice + 1} de 3`)
    }
  })

  test('cada slide é um picture com a arte de celular (390×290) até 899 px e a de computador (1440×320)', async () => {
    const wrapper = await montar()

    const picture = wrapper.findAll('.ts-banner__slide')[0]!.get('picture')
    const fonte = picture.get('source')
    expect(fonte.attributes('media')).toBe('(max-width: 899px)')
    expect(fonte.attributes('srcset')).toBe('/img/banners/ofertas-aro-m@2x.webp')
    expect([fonte.attributes('width'), fonte.attributes('height')]).toEqual(['390', '290'])
    const img = picture.get('img')
    expect(img.attributes('src')).toBe('/img/banners/ofertas-aro-c@2x.webp')
    expect([img.attributes('width'), img.attributes('height')]).toEqual(['1440', '320'])
  })

  test('o alt é o da API', async () => {
    const wrapper = await montar()

    expect(wrapper.find('.ts-banner__slide img').attributes('alt')).toBe(
      'Ofertas em pneus aro 17 a 22. Pneus para carros, SUVs e pick-ups com preço de promoção.',
    )
  })

  test('o primeiro banner tem fetchpriority="high" e não é preguiçoso; os outros têm loading="lazy"', async () => {
    const wrapper = await montar()

    const imagens = wrapper.findAll('.ts-banner__slide img')
    expect(imagens[0]!.attributes('fetchpriority')).toBe('high')
    expect(imagens[0]!.attributes('loading')).toBeUndefined()
    for (const img of imagens.slice(1)) {
      expect(img.attributes('loading')).toBe('lazy')
      expect(img.attributes('fetchpriority')).toBeUndefined()
    }
  })

  test('"Próxima campanha" mostra o segundo e marca o segundo ponto; "Ver campanha 3" vai direto ao terceiro', async () => {
    const wrapper = await montar()
    const slides = wrapper.findAll('.ts-banner__slide')
    const pontos = () => wrapper.findAll('.ts-banner__ponto')
    expect(pontos()[0]!.attributes('aria-current')).toBe('true')

    await wrapper.get('button[aria-label="Próxima campanha"]').trigger('click')

    expect(slides[1]!.element.scrollIntoView).toHaveBeenCalled()
    expect(vi.mocked(slides[1]!.element.scrollIntoView).mock.contexts[0]).toBe(slides[1]!.element)
    expect(pontos()[1]!.attributes('aria-current')).toBe('true')
    expect(pontos()[0]!.attributes('aria-current')).toBeUndefined()

    await wrapper.get('button[aria-label="Ver campanha 3"]').trigger('click')

    expect(pontos()[2]!.attributes('aria-current')).toBe('true')
    expect(vi.mocked(slides[2]!.element.scrollIntoView).mock.contexts.at(-1)).toBe(
      slides[2]!.element,
    )
  })

  test('com temporizadores falsos avançados em 30 segundos, o banner não muda', async () => {
    vi.useFakeTimers()
    const wrapper = await montar()

    await vi.advanceTimersByTimeAsync(30_000)

    expect(wrapper.findAll('.ts-banner__ponto')[0]!.attributes('aria-current')).toBe('true')
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled()
  })

  test('não existe setInterval nem autoplay no componente', () => {
    const fonte = readFileSync(join(import.meta.dirname, 'CarrosselBanners.vue'), 'utf8')
    const codigo = fonte.replace(/\/\/.*$/gm, '')

    expect(codigo).not.toMatch(/setInterval|autoplay/i)
  })

  test('com um banner só, não há setas nem pontos', async () => {
    const wrapper = await montar(osBannersDaHome().slice(0, 1))

    expect(wrapper.findAll('.ts-banner__slide')).toHaveLength(1)
    expect(wrapper.find('.ts-banner__controles').exists()).toBe(false)
    expect(wrapper.find('button').exists()).toBe(false)
  })

  test('banner sem href não é link', async () => {
    const [primeiro, ...resto] = osBannersDaHome()
    const wrapper = await montar([{ ...primeiro!, href: null }, ...resto])

    const slides = wrapper.findAll('.ts-banner__slide')
    expect(slides[0]!.find('a').exists()).toBe(false)
    expect(slides[1]!.get('a').attributes('href')).toBe('/#ofertas')
  })

  test('a seção tem aria-roledescription="carrossel" e o rótulo "Campanhas"', async () => {
    const wrapper = await montar()

    const secao = wrapper.get('section.ts-banner')
    expect(secao.attributes('aria-roledescription')).toBe('carrossel')
    expect(secao.attributes('aria-label')).toBe('Campanhas')
  })

  test('sem banners, nada é renderizado', async () => {
    const wrapper = await montar([])

    expect(wrapper.find('section').exists()).toBe(false)
  })
})

// T-1711 · REQ-17-03
describe('CarrosselBanners: medição', () => {
  test('a primeira campanha conta como vista, e a tocada como escolhida', async () => {
    const medidor = criarMedidorFalso()
    const banners = osBannersDaHome()
    const wrapper = await mountSuspended(CarrosselBanners, {
      props: { banners },
      global: { provide: { [SIMBOLO_MEDIDOR as unknown as string]: medidor } },
    })
    const link = wrapper.find('.ts-banner__slide a')
    link.element.addEventListener('click', (evento) => evento.preventDefault())

    await link.trigger('click')

    expect(medidor.eventos.map((evento) => evento.nome)).toEqual([
      'view_promotion',
      'select_promotion',
    ])
    expect(medidor.eventos[0]).toMatchObject({ ecommerce: { promotion_id: banners[0]!.id } })
  })
})
