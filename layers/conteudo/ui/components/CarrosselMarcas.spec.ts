import { mountSuspended } from '@nuxt/test-utils/runtime'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { asMarcasDaNavegacao } from '../../domain/__fabricas__/navegacao'
import CarrosselMarcas from './CarrosselMarcas.vue'

// T-0910 · REQ-09-09: os logos das marcas em carrossel manual.

function montar(marcas = asMarcasDaNavegacao()) {
  return mountSuspended(CarrosselMarcas, { props: { marcas } })
}

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('CarrosselMarcas', () => {
  test('mostra o H2 "As 17 marcas que vendemos" (a contagem recebida)', async () => {
    expect((await montar()).get('h2').text()).toBe('As 17 marcas que vendemos')
    expect((await montar(asMarcasDaNavegacao().slice(0, 5))).get('h2').text()).toBe(
      'As 5 marcas que vendemos',
    )
  })

  test('17 logos com alt igual ao nome, width, height e loading="lazy"', async () => {
    const imagens = (await montar()).findAll('.ts-marcas img')

    expect(imagens).toHaveLength(17)
    expect(imagens[0]!.attributes()).toMatchObject({
      src: '/img/marcas-web/alliance.webp',
      alt: 'Alliance',
      width: '152',
      height: '25',
      loading: 'lazy',
    })
  })

  test('cada uma das 17 marcas leva à própria página, sem abrir outra aba', async () => {
    const links = (await montar()).findAll('a.ts-marca')

    expect(links).toHaveLength(17)
    expect(links.map((link) => link.attributes('href'))).toEqual(
      asMarcasDaNavegacao().map((marca) => `/c/${marca.slug}`),
    )
    expect(links.every((link) => link.attributes('target') === undefined)).toBe(true)
  })

  test('marca externa abre em outra aba; com href: null, é só a imagem', async () => {
    const [primeira, segunda] = asMarcasDaNavegacao()
    const wrapper = await montar([
      { ...primeira!, href: 'https://exemplo.com.br/marca' },
      { ...segunda!, href: null },
    ])

    expect(wrapper.get('a.ts-marca').attributes()).toMatchObject({
      target: '_blank',
      rel: 'noopener noreferrer',
    })
    expect(wrapper.findAll('span.ts-marca')).toHaveLength(1)
  })

  test('as setas "Marcas anteriores" e "Próximas marcas" movem o trilho', async () => {
    const wrapper = await montar()
    const itens = wrapper.findAll('.ts-marcas > li')

    await wrapper.get('button[aria-label="Próximas marcas"]').trigger('click')
    expect(vi.mocked(itens[1]!.element.scrollIntoView).mock.contexts[0]).toBe(itens[1]!.element)

    await wrapper.get('button[aria-label="Marcas anteriores"]').trigger('click')
    expect(vi.mocked(itens[0]!.element.scrollIntoView).mock.contexts.at(-1)).toBe(itens[0]!.element)
  })

  test('com temporizadores falsos avançados em 30 segundos, o trilho não se move; não há botão de pausa', async () => {
    vi.useFakeTimers()
    const wrapper = await montar()

    await vi.advanceTimersByTimeAsync(30_000)

    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled()
    expect(wrapper.findAll('button')).toHaveLength(2)
    expect(wrapper.find('button[aria-label*="Pausar"]').exists()).toBe(false)
  })

  test('sem marcas, o bloco não é renderizado', async () => {
    expect((await montar([])).find('section').exists()).toBe(false)
  })
})
