import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { rotas } from '#layers/shared'
import { NOME_DO_3084, umCarrinhoComoDaApi } from '../../domain/__fabricas__/carrinho'
import BarraDoCarrinhoCelular from './BarraDoCarrinhoCelular.vue'
import LinhaDoCarrinho from './LinhaDoCarrinho.vue'
import ResumoDoCarrinho from './ResumoDoCarrinho.vue'

// T-1444 · REQ-14-13: os blocos da página `/cart`, com o carrinho como veio da API.
function texto(conteudo: string): string {
  return conteudo.replace(/\s+/g, ' ').trim()
}

const carrinho = umCarrinhoComoDaApi()
const item = carrinho.itens()[0]!
const totais = carrinho.totais()!

describe('LinhaDoCarrinho', () => {
  test('mostra o nome como link do produto, o preço de cada e o total da linha que a API mandou', async () => {
    const wrapper = await mountSuspended(LinhaDoCarrinho, { props: { item } })

    const link = wrapper.get('.ts-carrinho__nome a')
    expect(link.text()).toBe(NOME_DO_3084)
    expect(link.attributes('href')).toBe(rotas.produto(item.produto))
    expect(texto(wrapper.text())).toContain('R$ 502,55 à vista, cada')
    expect(texto(wrapper.get('.ts-carrinho__subtotal').text())).toContain('R$ 1.005,10')
  })

  test('quantidade e "Remover" saem como intenções', async () => {
    const wrapper = await mountSuspended(LinhaDoCarrinho, { props: { item } })

    await wrapper.get('button[aria-label="Pôr mais um"]').trigger('click')
    await wrapper.get(`button[aria-label="Remover ${NOME_DO_3084}"]`).trigger('click')

    expect(wrapper.emitted('alterar')).toEqual([[3]])
    expect(wrapper.emitted('remover')).toHaveLength(1)
  })
})

describe('ResumoDoCarrinho', () => {
  const base = { totais, quantidade: 2, urlDoCheckout: '' }

  test('mostra o total à vista e em até 12x, como vieram da API', async () => {
    const wrapper = await mountSuspended(ResumoDoCarrinho, { props: base })

    expect(texto(wrapper.text())).toContain('R$ 1.005,10')
    expect(texto(wrapper.text())).toContain('R$ 1.058,00 em até 12x de R$ 88,17 sem juros')
    expect(texto(wrapper.text())).toContain('Calcule pelo CEP')
  })

  test('com o frete calculado, mostra o valor e o prazo', async () => {
    const wrapper = await mountSuspended(ResumoDoCarrinho, {
      props: { ...base, frete: { valor: 'Frete grátis', prazo: 'Chega em 2 a 4 dias úteis' } },
    })

    expect(texto(wrapper.text())).toContain('Frete grátis')
    expect(texto(wrapper.text())).toContain('Chega em 2 a 4 dias úteis')
  })

  test('com URL de checkout, "Finalizar compra" é um link para ela', async () => {
    const wrapper = await mountSuspended(ResumoDoCarrinho, {
      props: { ...base, urlDoCheckout: 'https://pagamento.exemplo.com.br' },
    })

    const link = wrapper.get('a.ts-btn--acao')
    expect(link.text()).toBe('Finalizar compra')
    expect(link.attributes('href')).toBe('https://pagamento.exemplo.com.br')
  })

  test('sem URL de checkout, o botão avisa que o pagamento não está ligado e oferece o WhatsApp', async () => {
    const wrapper = await mountSuspended(ResumoDoCarrinho, {
      props: { ...base, hrefWhatsapp: 'https://wa.me/554133172251' },
    })
    expect(wrapper.find('.ts-resumo__aviso').exists()).toBe(false)

    await wrapper.get('button.ts-btn--acao').trigger('click')

    const aviso = wrapper.get('.ts-resumo__aviso')
    expect(aviso.text()).toContain('pagamento online ainda não está ligado')
    expect(aviso.get('a').attributes('href')).toBe('https://wa.me/554133172251')
  })

  test('com alteração no ar, os valores ficam marcados como ocupados', async () => {
    const wrapper = await mountSuspended(ResumoDoCarrinho, {
      props: { ...base, atualizando: true },
    })

    expect(wrapper.get('[data-totais]').attributes('aria-busy')).toBe('true')
  })
})

describe('BarraDoCarrinhoCelular', () => {
  test('mostra o total à vista e pede para finalizar', async () => {
    const wrapper = await mountSuspended(BarraDoCarrinhoCelular, {
      props: { totais, urlDoCheckout: '' },
    })

    expect(texto(wrapper.text())).toContain('R$ 1.005,10')
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('finalizar')).toHaveLength(1)
  })
})
