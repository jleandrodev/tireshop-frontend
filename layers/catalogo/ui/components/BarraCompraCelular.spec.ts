import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { umProduto, umProdutoSemEstoque } from '../../domain/__fabricas__/produto'
import BarraCompraCelular from './BarraCompraCelular.vue'

// T-0428 · REQ-04-18: a barra de compra do celular recebe o produto e emite `comprar`.

function texto(valor: string): string {
  return valor.replace(/\s+/g, ' ').trim()
}

describe('BarraCompraCelular', () => {
  test('mostra "R$ 529,00" e "12x de R$ 44,08 · R$ 502,55 à vista"', async () => {
    const wrapper = await mountSuspended(BarraCompraCelular, { props: { produto: umProduto() } })

    expect(texto(wrapper.get('.ts-barra-compra__preco strong').text())).toBe('R$ 529,00')
    expect(texto(wrapper.get('.ts-barra-compra__preco span').text())).toBe(
      '12x de R$ 44,08 · R$ 502,55 à vista',
    )
  })

  test('Comprar emite "comprar" e usa o verde de ação', async () => {
    const wrapper = await mountSuspended(BarraCompraCelular, { props: { produto: umProduto() } })

    const botao = wrapper.get('button')
    expect(botao.classes()).toContain('ts-btn--acao')
    await botao.trigger('click')
    expect(wrapper.emitted('comprar')).toHaveLength(1)
  })

  test('sem estoque, a barra não existe', async () => {
    const wrapper = await mountSuspended(BarraCompraCelular, {
      props: { produto: umProdutoSemEstoque() },
    })

    expect(wrapper.find('.ts-barra-compra').exists()).toBe(false)
  })
})
