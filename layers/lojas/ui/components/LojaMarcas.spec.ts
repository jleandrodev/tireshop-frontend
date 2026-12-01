import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { umaLoja } from '../../domain/__fabricas__/loja'
import LojaMarcas from './LojaMarcas.vue'

// T-1223 · REQ-12-16 (RNF-02, CA-12-09): os logos das marcas em guias, com Pneus aberto.

function texto(valor: string): string {
  return valor.replace(/\s+/g, ' ').trim()
}

function montar(loja = umaLoja()) {
  return mountSuspended(LojaMarcas, { props: { loja }, attachTo: document.body })
}

describe('LojaMarcas', () => {
  test('com Curitiba, 6 guias na ordem, cada uma com a contagem', async () => {
    const wrapper = await montar()

    expect(wrapper.get('h2').text()).toBe('Marcas que a loja trabalha')
    expect(wrapper.get('[role="tablist"]').attributes('aria-label')).toBe('Tipos de marca')
    const guias = wrapper.findAll('[role="tab"]').map((guia) => texto(guia.text()))
    expect(guias).toEqual([
      'Pneus 5',
      'Freios 14',
      'Suspensão 7',
      'Filtros 6',
      'Óleo de motor 1',
      'Outras marcas 8',
    ])
  })

  test('"Pneus" começa selecionada, e só o painel dela está visível', async () => {
    const wrapper = await montar()

    const [pneus] = wrapper.findAll('[role="tab"]')
    expect(pneus!.attributes('aria-selected')).toBe('true')
    const visiveis = wrapper
      .findAll('[role="tabpanel"]')
      .filter((painel) => painel.attributes('hidden') === undefined)
    expect(visiveis).toHaveLength(1)
    expect(visiveis[0]!.attributes('aria-labelledby')).toBe(pneus!.attributes('id'))
    expect(visiveis[0]!.findAll('img')).toHaveLength(5)
  })

  test('seta para a direita vai para "Freios"; End, para "Outras marcas"; Home volta a "Pneus"', async () => {
    const wrapper = await montar()
    const guias = () => wrapper.findAll('[role="tab"]')

    await guias()[0]!.trigger('keydown', { key: 'ArrowRight' })
    expect(guias()[1]!.attributes('aria-selected')).toBe('true')
    expect(document.activeElement).toBe(guias()[1]!.element)
    const painel = wrapper
      .findAll('[role="tabpanel"]')
      .find((p) => p.attributes('hidden') === undefined)!
    expect(painel.findAll('img')).toHaveLength(14)

    await guias()[1]!.trigger('keydown', { key: 'End' })
    expect(guias()[5]!.attributes('aria-selected')).toBe('true')

    await guias()[5]!.trigger('keydown', { key: 'Home' })
    expect(guias()[0]!.attributes('aria-selected')).toBe('true')
    expect(document.activeElement).toBe(guias()[0]!.element)
    wrapper.unmount()
  })

  test('cada item é um logo com o nome no alt, width e height; sem ladrilho de texto', async () => {
    const wrapper = await montar()

    const itens = wrapper.findAll('.ts-marcas-loja__logos li')
    expect(itens.length).toBe(5 + 14 + 7 + 6 + 1 + 8)
    for (const item of itens) {
      const img = item.get('img')
      expect(img.attributes('alt')).toBeTruthy()
      expect(img.attributes('width')).toBeTruthy()
      expect(img.attributes('height')).toBeTruthy()
      expect(item.text()).toBe('')
    }
    const alts = wrapper.findAll('.ts-marcas-loja__logos img').map((img) => img.attributes('alt'))
    expect(alts).toContain('Yokohama')
  })

  test('com Joinville (3 grupos), há 3 guias', async () => {
    const wrapper = await montar(umaLoja({ marcas: umaLoja().marcas.slice(0, 3) }))

    expect(wrapper.findAll('[role="tab"]')).toHaveLength(3)
  })

  test('sem grupo nenhum, a seção não é renderizada', async () => {
    const wrapper = await montar(umaLoja({ marcas: [] }))

    expect(wrapper.find('section').exists()).toBe(false)
  })
})
