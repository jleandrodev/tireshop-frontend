import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { umProdutoSemEstoque } from '../../domain/__fabricas__/produto'
import BlocoSemEstoque from './BlocoSemEstoque.vue'

// T-0429 · REQ-04-20: o cartão do produto sem estoque.

function texto(valor: string): string {
  return valor.replace(/\s+/g, ' ').trim()
}

function montar(props: Record<string, unknown> = {}) {
  return mountSuspended(BlocoSemEstoque, {
    props: { produto: umProdutoSemEstoque(), whatsapp: '554133172251', ...props },
    slots: { default: () => 'FORMULÁRIO' },
  })
}

describe('BlocoSemEstoque', () => {
  test('mostra "Sem estoque no momento" e "Previsão de chegada: 12 de dezembro"', async () => {
    const wrapper = await montar()

    expect(wrapper.get('.ts-compra__status').text()).toBe('Sem estoque no momento')
    expect(texto(wrapper.text())).toContain('Previsão de chegada: 12 de dezembro')
  })

  test('sem previsão, não inventa data', async () => {
    const wrapper = await montar({ produto: umProdutoSemEstoque({ previsaoChegada: undefined }) })

    expect(wrapper.text()).not.toContain('Previsão de chegada')
    expect(wrapper.text()).toContain('Deixe seu e-mail')
  })

  test('o Avise-me entra pelo encaixe', async () => {
    const wrapper = await montar()

    expect(wrapper.text()).toContain('FORMULÁRIO')
  })

  test('o texto tem o link para as alternativas e o do WhatsApp', async () => {
    const wrapper = await montar()

    expect(wrapper.get('a[href="#alternativas"]').text()).toBe('alternativas na mesma medida')
    expect(wrapper.get('a[href="https://wa.me/554133172251"]').text()).toBe('WhatsApp')
  })

  test('sem a seção de alternativas, o link para ela some', async () => {
    const wrapper = await montar({ alternativas: false })

    expect(wrapper.find('a[href="#alternativas"]').exists()).toBe(false)
    expect(texto(wrapper.get('.ts-compra__kit').text())).toBe('Enquanto isso, fale no WhatsApp.')
  })

  test('não mostra preço, quantidade nem Comprar', async () => {
    const wrapper = await montar()

    expect(wrapper.text()).not.toContain('R$')
    expect(wrapper.find('output').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('Comprar')
  })
})
