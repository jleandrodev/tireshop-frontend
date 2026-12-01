import { mountSuspended } from '@nuxt/test-utils/runtime'
import { h } from 'vue'
import { describe, expect, test } from 'vitest'
import { umaLoja } from '../../domain/__fabricas__/loja'
import LojaVitrine from './LojaVitrine.vue'

// T-1221 · REQ-12-14: a vitrine da loja recebe os cards por slot (a página põe o `CardProduto`
// de variante `loja`); aqui, um item de prova no lugar do card.

function texto(valor: string): string {
  return valor.replace(/\s+/g, ' ').trim()
}

function montar(loja = umaLoja()) {
  return mountSuspended(LojaVitrine, {
    props: { loja },
    slots: {
      default: ({ produto, linkWhatsapp }: { produto: { id: string }; linkWhatsapp: string }) =>
        h('article', { class: 'prova', 'data-whatsapp': linkWhatsapp }, produto.id),
    },
  })
}

describe('LojaVitrine', () => {
  test('mostra o título "Ofertas da loja" e a frase da loja de Curitiba', async () => {
    const wrapper = await montar()

    expect(wrapper.get('h2').text()).toBe('Ofertas da loja')
    expect(texto(wrapper.get('.ts-secao__intro').text())).toBe(
      'Produtos em destaque na loja de Curitiba. Fale com a equipe para confirmar preço e estoque.',
    )
  })

  test('entrega ao slot cada um dos 4 produtos, com o WhatsApp da loja, na grade de loja', async () => {
    const wrapper = await montar()

    const grade = wrapper.get('.ts-grade-produtos.ts-grade-produtos--loja')
    const itens = grade.findAll('article.prova')
    expect(itens).toHaveLength(4)
    expect(itens[0]!.text()).toBe('3084')
    expect(itens[0]!.attributes('data-whatsapp')).toBe('https://wa.me/5541984816579')
  })

  test('com a lista vazia, não renderiza nada', async () => {
    const wrapper = await montar(umaLoja({ vitrine: [] }))

    expect(wrapper.find('section').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('Ofertas da loja')
  })
})
