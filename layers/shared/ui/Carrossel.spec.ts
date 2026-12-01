import { mountSuspended } from '@nuxt/test-utils/runtime'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import Carrossel from './Carrossel.vue'

// T-0111 · REQ-01-12 (RF-17, RNF-02): o carrossel só anda por ação do usuário — sem `setInterval`,
// sem prop de rotação automática.

const SLIDES = ['Pneu A', 'Pneu B', 'Pneu C']

function montar(props: Record<string, unknown> = {}) {
  return mountSuspended(Carrossel, {
    props: { slides: SLIDES, ariaLabel: 'Produtos relacionados', ...props },
    slots: {
      slide: '<template #slide="{ slide }">{{ slide }}</template>',
    },
  })
}

describe('Carrossel', () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  test('"Anterior" começa desativado; "Próximo" fica desativado no último slide', async () => {
    const wrapper = await montar()
    const anterior = wrapper.get('button[aria-label="Anterior"]')
    const proximo = wrapper.get('button[aria-label="Próximo"]')

    expect(anterior.attributes('disabled')).toBe('')
    expect(proximo.attributes('disabled')).toBeUndefined()

    await proximo.trigger('click')
    await proximo.trigger('click')

    expect(proximo.attributes('disabled')).toBe('')
    expect(anterior.attributes('disabled')).toBeUndefined()
  })

  test('clicar em "Próximo" rola o trilho um passo (largura do item mais o espaço entre eles)', async () => {
    const wrapper = await montar()

    await wrapper.get('button[aria-label="Próximo"]').trigger('click')

    // `scrollIntoView` é mockado no prototype (compartilhado por todo elemento); por isso a
    // verificação de "foi no item certo" é pelo `this` da chamada (`mock.contexts`), não por
    // comparar funções diferentes.
    const itens = wrapper.findAll('.ts-carrossel__item')
    const chamadas = vi.mocked(itens[1]!.element.scrollIntoView).mock
    expect(chamadas.calls).toHaveLength(1)
    expect(chamadas.contexts[0]).toBe(itens[1]!.element)
  })

  test('com pontos, há um botão por slide, e o atual tem aria-current="true"', async () => {
    const wrapper = await montar({ comPontos: true })
    const pontos = wrapper.findAll('.ts-carrossel__ponto')

    expect(pontos).toHaveLength(3)
    expect(pontos[0]!.attributes('aria-current')).toBe('true')
    expect(pontos[1]!.attributes('aria-current')).toBe('false')
  })

  test('clicar em um ponto leva ao slide dele', async () => {
    const wrapper = await montar({ comPontos: true })
    const pontos = wrapper.findAll('.ts-carrossel__ponto')

    await pontos[2]!.trigger('click')

    expect(pontos[2]!.attributes('aria-current')).toBe('true')
    const itens = wrapper.findAll('.ts-carrossel__item')
    expect(itens[2]!.element.scrollIntoView).toHaveBeenCalledOnce()
  })

  test('com prefers-reduced-motion, a rolagem não é animada', async () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({
      matches: true,
      media: '(prefers-reduced-motion: reduce)',
    } as MediaQueryList)
    const wrapper = await montar()

    await wrapper.get('button[aria-label="Próximo"]').trigger('click')

    const itens = wrapper.findAll('.ts-carrossel__item')
    expect(itens[1]!.element.scrollIntoView).toHaveBeenCalledWith(
      expect.objectContaining({ behavior: 'instant' }),
    )
  })

  test('com temporizadores falsos, 10 segundos se passam e a posição não muda (não há setInterval)', async () => {
    vi.useFakeTimers()
    const wrapper = await montar({ comPontos: true })

    await vi.advanceTimersByTimeAsync(10_000)

    expect(wrapper.findAll('.ts-carrossel__ponto')[0]!.attributes('aria-current')).toBe('true')
    vi.useRealTimers()
  })

  test('as setas e os pontos têm nome acessível ("Anterior", "Próximo", "Ir para o slide 2 de 3")', async () => {
    const wrapper = await montar({ comPontos: true })

    expect(wrapper.find('button[aria-label="Anterior"]').exists()).toBe(true)
    expect(wrapper.find('button[aria-label="Próximo"]').exists()).toBe(true)
    expect(wrapper.find('button[aria-label="Ir para o slide 2 de 3"]').exists()).toBe(true)
  })

  test('sem slides, o componente não renderiza nada', async () => {
    const wrapper = await montar({ slides: [] })

    expect(wrapper.find('.ts-carrossel').exists()).toBe(false)
    expect(wrapper.text()).toBe('')
  })
})

// T-0907/T-0910/T-0911/T-0912 (módulo 09): o mesmo carrossel com a marcação de cada bloco da Home.
describe('Carrossel: variações da Home', () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  test('rótulos das setas, tag e classes do trilho e do item vêm por prop', async () => {
    const wrapper = await montar({
      rotuloAnterior: 'Loja anterior',
      rotuloProximo: 'Próxima loja',
      tagTrilho: 'ol',
      classeTrilho: 'ts-lojas',
      classeControles: 'ts-carrossel__controles ts-lojas__controles',
    })

    expect(wrapper.find('ol.ts-lojas').exists()).toBe(true)
    expect(wrapper.findAll('ol.ts-lojas > li')).toHaveLength(3)
    expect(wrapper.find('.ts-lojas__controles button[aria-label="Loja anterior"]').exists()).toBe(
      true,
    )
    expect(wrapper.find('button[aria-label="Próxima loja"]').exists()).toBe(true)
  })

  test('com o trilho em div, os itens são div e recebem os atributos por índice', async () => {
    const wrapper = await montar({
      tagTrilho: 'div',
      classeTrilho: 'ts-banner__trilho',
      classeItem: 'ts-banner__slide',
      atributosDoItem: (indice: number) => ({ role: 'group', 'aria-label': `${indice + 1} de 3` }),
    })

    const slides = wrapper.findAll('div.ts-banner__trilho > div.ts-banner__slide')
    expect(slides).toHaveLength(3)
    expect(slides[1]!.attributes('role')).toBe('group')
    expect(slides[1]!.attributes('aria-label')).toBe('2 de 3')
  })

  test('o encaixe "controles" substitui as setas e recebe irPara e o índice atual', async () => {
    const wrapper = await mountSuspended(Carrossel, {
      props: { slides: SLIDES },
      slots: {
        slide: '<template #slide="{ slide }">{{ slide }}</template>',
        controles:
          '<template #controles="{ irPara, indiceAtual, total }"><button class="ir" @click="irPara(2)">{{ indiceAtual }}/{{ total }}</button></template>',
      },
    })

    expect(wrapper.find('button[aria-label="Anterior"]').exists()).toBe(false)
    expect(wrapper.get('button.ir').text()).toBe('0/3')
    await wrapper.get('button.ir').trigger('click')
    expect(wrapper.get('button.ir').text()).toBe('2/3')
  })

  test('com controlesAntes, os controles vêm antes do trilho', async () => {
    const wrapper = await mountSuspended(Carrossel, {
      props: { slides: SLIDES, controlesAntes: true },
      slots: {
        slide: '<template #slide="{ slide }">{{ slide }}</template>',
        controles: '<template #controles><div class="cabeca" /></template>',
      },
    })

    const filhos = [...wrapper.get('.ts-carrossel').element.children]
    expect(filhos[0]!.classList.contains('cabeca')).toBe(true)
    expect(filhos[1]!.tagName).toBe('UL')
  })

  test('o índice acompanha a rolagem do trilho (arraste ou teclado)', async () => {
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((fn) => {
      fn(0)
      return 0
    })
    const wrapper = await montar({ comPontos: true })
    const trilho = wrapper.get('ul').element
    const itens = wrapper.findAll('.ts-carrossel__item')
    for (const item of itens) {
      vi.spyOn(item.element, 'getBoundingClientRect').mockReturnValue({ width: 300 } as DOMRect)
    }
    Object.defineProperty(trilho, 'scrollWidth', { value: 900, configurable: true })
    Object.defineProperty(trilho, 'clientWidth', { value: 300, configurable: true })
    trilho.scrollLeft = 300

    trilho.dispatchEvent(new Event('scroll'))
    await wrapper.vm.$nextTick()

    expect(wrapper.findAll('.ts-carrossel__ponto')[1]!.attributes('aria-current')).toBe('true')
    expect(wrapper.get('button[aria-label="Anterior"]').attributes('disabled')).toBeUndefined()
  })
})
