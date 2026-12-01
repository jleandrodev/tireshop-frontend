import { mountSuspended } from '@nuxt/test-utils/runtime'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { rotas } from '#layers/shared'
import { asLojasDoHub } from '../../domain/__fabricas__/loja'
import type { EstadoDasLojasDaHome } from '../composables/use-lojas-da-home'
import LojasDaHome from './LojasDaHome.vue'

// T-0911 · REQ-09-06: a seção de lojas da Home (as 5 lojas de `lojas.json`, pela fábrica).

function texto(valor: string): string {
  return valor.replace(/\s+/g, ' ').trim()
}

function montar(estado: EstadoDasLojasDaHome = 'sucesso', lojas = asLojasDoHub()) {
  return mountSuspended(LojasDaHome, { props: { lojas, estado } })
}

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('LojasDaHome', () => {
  test('há o H2 da seção, a introdução e o link "Ver todas as lojas"', async () => {
    const wrapper = await montar()

    expect(texto(wrapper.get('h2').text())).toBe(
      'Cinco lojas físicas, do Rio Grande do Sul a São Paulo',
    )
    expect(wrapper.get('.ts-secao__intro').text()).toContain('desde 2001')
    const link = wrapper.get('.ts-secao__cabeca a.ts-link')
    expect(link.text()).toBe('Ver todas as lojas')
    expect(link.attributes('href')).toBe(rotas.lojas())
  })

  test('com as 5 lojas, renderiza 5 cartões numa ol "Lojas físicas", na ordem recebida (Novo Hamburgo primeiro)', async () => {
    const wrapper = await montar()

    const lista = wrapper.get('ol.ts-lojas')
    expect(lista.attributes('aria-label')).toBe('Lojas físicas')
    const cidades = lista.findAll('li .ts-loja h3').map((h3) => texto(h3.text()))
    expect(cidades).toHaveLength(5)
    expect(cidades[0]).toBe('Novo Hamburgo RS')
    expect(cidades.at(-1)).toBe('Ribeirão Preto SP')
  })

  test('cada cartão tem a cidade em H3, o endereço, o horário, o telefone tel: e "Ver a loja" para rotas.loja', async () => {
    const wrapper = await montar()

    const cartao = wrapper.findAll('.ts-loja')[0]!
    expect(cartao.find('h3').exists()).toBe(true)
    expect(cartao.get('address').text().length).toBeGreaterThan(0)
    expect(cartao.get('.ts-loja__horario').text().length).toBeGreaterThan(0)
    expect(cartao.get('a.ts-loja__tel').attributes('href')).toMatch(/^tel:/)
    const botao = cartao.get('a.ts-loja__btn')
    expect(texto(botao.text())).toBe('Ver a loja')
    expect(botao.classes()).toContain('ts-btn--brand')
    expect(botao.attributes('href')).toBe(rotas.loja('novo-hamburgo'))
  })

  test('as setas "Loja anterior" e "Próxima loja" movem o trilho; a primeira começa desativada', async () => {
    const wrapper = await montar()
    const anterior = wrapper.get('button[aria-label="Loja anterior"]')
    const itens = wrapper.findAll('ol.ts-lojas > li')

    expect(anterior.attributes('disabled')).toBe('')
    await wrapper.get('button[aria-label="Próxima loja"]').trigger('click')

    expect(vi.mocked(itens[1]!.element.scrollIntoView).mock.contexts[0]).toBe(itens[1]!.element)
    expect(anterior.attributes('disabled')).toBeUndefined()
  })

  test('com temporizadores falsos avançados em 30 segundos, o trilho não se move', async () => {
    vi.useFakeTimers()
    const wrapper = await montar()

    await vi.advanceTimersByTimeAsync(30_000)

    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled()
    expect(wrapper.get('button[aria-label="Loja anterior"]').attributes('disabled')).toBe('')
  })

  test('carregando, mostra 5 esqueletos de cartão', async () => {
    const wrapper = await montar('carregando', [])

    expect(wrapper.get('ol.ts-lojas').attributes('aria-busy')).toBe('true')
    expect(wrapper.findAll('.ts-esqueleto')).toHaveLength(5)
  })

  test('sem lojas, ou em erro, a seção não é renderizada', async () => {
    expect((await montar('vazio', [])).find('section').exists()).toBe(false)
    expect((await montar('erro', [])).find('section').exists()).toBe(false)
  })
})
