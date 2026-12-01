import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import SeletorQuantidade from './SeletorQuantidade.vue'

// T-0421 · REQ-04-07: a quantidade vai de 1 a 8 (limites por props, a regra é do Carrinho).

function montar(modelValue: number, limites: { minimo?: number; maximo?: number } = {}) {
  return mountSuspended(SeletorQuantidade, {
    props: { modelValue, minimo: 1, maximo: 8, ...limites },
  })
}

describe('SeletorQuantidade', () => {
  test('começa em 1, com "Menos um pneu" desativado', async () => {
    const wrapper = await montar(1)

    expect(wrapper.get('output').text()).toBe('1')
    expect(wrapper.get('button[aria-label="Menos um pneu"]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('button[aria-label="Mais um pneu"]').attributes('disabled')).toBeUndefined()
  })

  test('"Mais um pneu" soma 1 e emite update:modelValue', async () => {
    const wrapper = await montar(1)

    await wrapper.get('button[aria-label="Mais um pneu"]').trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([[2]])
  })

  test('"Menos um pneu" tira 1', async () => {
    const wrapper = await montar(3)

    await wrapper.get('button[aria-label="Menos um pneu"]').trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([[2]])
  })

  test('em 8, "Mais um pneu" fica desativado e o valor não passa', async () => {
    const wrapper = await montar(8)

    const mais = wrapper.get('button[aria-label="Mais um pneu"]')
    expect(mais.attributes('disabled')).toBeDefined()
    await mais.trigger('click')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  test('o valor está em um output com aria-live="polite"', async () => {
    const wrapper = await montar(4)

    const saida = wrapper.get('output')
    expect(saida.attributes('aria-live')).toBe('polite')
    expect(saida.text()).toBe('4')
  })

  test.each([
    [0, '1'],
    [12, '8'],
  ])(
    'valor recebido fora dos limites (%p) é mostrado dentro deles (%p)',
    async (recebido, visto) => {
      const wrapper = await montar(recebido)

      expect(wrapper.get('output').text()).toBe(visto)
    },
  )

  test('os limites vêm por props', async () => {
    const wrapper = await montar(2, { maximo: 2 })

    expect(wrapper.get('button[aria-label="Mais um pneu"]').attributes('disabled')).toBeDefined()
  })

  test('os dois botões ficam na caixa ts-compra__qtd, que os desenha com 48×52 px', async () => {
    // A medida em px depende do CSS (catalogo.css: `.ts-compra__qtd button { width: 48px;
    // height: 52px }`), que o ambiente de componente não carrega; o e2e mede de verdade (T-0428).
    const wrapper = await montar(1)

    expect(wrapper.get('.ts-compra__qtd').findAll('button')).toHaveLength(2)
  })
})
