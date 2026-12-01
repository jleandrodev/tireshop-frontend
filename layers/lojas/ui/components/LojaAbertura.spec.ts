import { mountSuspended } from '@nuxt/test-utils/runtime'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { umaLoja, umaLojaDeNovoHamburgo } from '../../domain/__fabricas__/loja'
import LojaAbertura from './LojaAbertura.vue'

// T-1219 · REQ-12-10, REQ-12-12: a abertura escolhe entre a introdução clara (com banners) e o
// hero preto (sem banners), com o mesmo conteúdo. Alturas e cor de fundo: e2e da T-1226.

function texto(valor: string): string {
  return valor.replace(/\s+/g, ' ').trim()
}

function montar(loja = umaLoja()) {
  return mountSuspended(LojaAbertura, { props: { loja } })
}

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn()
})

const SEM_BANNERS = () => umaLoja({ banners: [] })

describe('LojaAbertura', () => {
  test('com banners, renderiza o carrossel e, logo depois, a introdução clara; sem hero', async () => {
    const wrapper = await montar()

    const banners = wrapper.find('.ts-banner--faixa')
    const introducao = wrapper.find('header.ts-loja-intro')
    expect(banners.exists()).toBe(true)
    expect(introducao.exists()).toBe(true)
    expect(banners.element.nextElementSibling).toBe(introducao.element)
    expect(wrapper.find('.ts-loja-hero').exists()).toBe(false)
  })

  test('sem banners, renderiza só o hero preto', async () => {
    const wrapper = await montar(SEM_BANNERS())

    expect(wrapper.find('header.ts-loja-hero').exists()).toBe(true)
    expect(wrapper.find('.ts-banner').exists()).toBe(false)
    expect(wrapper.find('.ts-loja-intro').exists()).toBe(false)
  })

  test('nos dois casos há um único h1, com "TireShop Autocenter" como prefixo e a cidade', async () => {
    for (const [loja, bloco] of [
      [umaLoja(), 'intro'],
      [SEM_BANNERS(), 'hero'],
    ] as const) {
      const wrapper = await montar(loja)

      const h1s = wrapper.findAll('h1')
      expect(h1s).toHaveLength(1)
      expect(h1s[0]!.find(`.ts-loja-${bloco}__prefixo`).text()).toBe('TireShop Autocenter')
      expect(texto(h1s[0]!.text())).toBe('TireShop Autocenter Loja de pneus em Curitiba')
    }
  })

  test('a frase de apresentação é a recebida, sem correção', async () => {
    const wrapper = await montar()

    expect(wrapper.find('.ts-loja-intro__frase').text()).toBe(
      'O autocenter TireShop de Curitiba está pronta para atendê-lo! Nossa empresa está te esperando com promoções especiais. Confira!',
    )
  })

  test('o botão "WhatsApp (41) 98481-6579" aponta para o WhatsApp da loja', async () => {
    for (const loja of [umaLoja(), SEM_BANNERS()]) {
      const wrapper = await montar(loja)

      const botao = wrapper.find('header .ts-btn--whatsapp')
      expect(texto(botao.text())).toBe('WhatsApp (41) 98481-6579')
      expect(botao.attributes('href')).toBe('https://wa.me/5541984816579')
    }
  })

  test('"Agendar serviços" só com URL de agendamento (Novo Hamburgo)', async () => {
    const novoHamburgo = await montar(umaLojaDeNovoHamburgo())
    const agendar = novoHamburgo.findAll('header a').find((a) => a.text() === 'Agendar serviços')
    expect(agendar?.attributes('href')).toBe(
      'https://www.tireshop.com.br/Lojas/NovoHamburgo/Agendamento',
    )

    const curitiba = await montar(SEM_BANNERS())
    expect(curitiba.text()).not.toContain('Agendar')
  })

  test('a fachada tem alt, width, height e a legenda com o logradouro', async () => {
    for (const loja of [umaLoja(), SEM_BANNERS()]) {
      const wrapper = await montar(loja)

      const figura = wrapper.find('header figure')
      const img = figura.get('img')
      expect(img.attributes('alt')).toBe('Fachada da TireShop Curitiba')
      expect(img.attributes('width')).toBe('525')
      expect(img.attributes('height')).toBe('241')
      expect(figura.get('figcaption').text()).toBe('Rua Westphalen, 2880')
    }
  })

  test('nenhum dos dois tem endereço em lista, link de orçamento ou link de mapa', async () => {
    for (const loja of [umaLoja(), SEM_BANNERS()]) {
      const wrapper = await montar(loja)

      const abertura = wrapper.find('header')
      expect(abertura.find('address').exists()).toBe(false)
      expect(abertura.find('ul').exists()).toBe(false)
      const hrefs = abertura.findAll('a').map((a) => a.attributes('href') ?? '')
      expect(hrefs.some((href) => href.includes('Orcamento'))).toBe(false)
      expect(hrefs.some((href) => /goo\.gl|google\.com\/maps/.test(href))).toBe(false)
    }
  })

  test('a cidade amarela só existe no hero; na introdução clara, a cidade tem o traço', async () => {
    const introducao = await montar()
    expect(introducao.find('.ts-loja-intro__cidade').text()).toBe('Curitiba')
    expect(introducao.find('.ts-loja-hero__cidade').exists()).toBe(false)

    const hero = await montar(SEM_BANNERS())
    expect(hero.find('.ts-loja-hero__cidade').text()).toBe('Curitiba')
  })
})
