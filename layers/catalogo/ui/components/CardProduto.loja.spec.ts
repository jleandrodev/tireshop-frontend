import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { Dinheiro } from '#layers/shared'
import { umProdutoResumo } from '../../domain/__fabricas__/produto'
import { Preco } from '../../domain/preco'
import CardProduto from './CardProduto.vue'

// T-1221 · REQ-12-14 (spec 12, CA-12-08): a variante de loja do card, na vitrine "Ofertas da loja"
// — o primeiro produto de `loja-curitiba.json`, com o preço da loja como veio da API.

const NOME = 'Pneu Hankook Ventus Prime 2 K115 225/45 R17 91V (Pneu Original Hyundai i30 e VW Golf)'
const WHATSAPP = 'https://wa.me/5541984816579'

function texto(valor: string): string {
  return valor.replace(/\s+/g, ' ').trim()
}

function dinheiro(centavos: number): Dinheiro {
  const resultado = Dinheiro.deCentavos(centavos)
  if (!resultado.ok) throw new Error('dinheiro de prova inválido')
  return resultado.valor
}

function precoDaLoja(): Preco {
  const resultado = Preco.de({
    parcelado: { total: dinheiro(52900), parcelas: 10, valorParcela: dinheiro(5290) },
    aVista: { valor: dinheiro(49726), descontoPercentual: 6 },
  })
  if (!resultado.ok) throw new Error('preço de prova inválido')
  return resultado.valor
}

function montar() {
  return mountSuspended(CardProduto, {
    props: {
      produto: umProdutoResumo({ nome: NOME, preco: precoDaLoja() }),
      variante: 'loja',
      linkWhatsapp: WHATSAPP,
    },
  })
}

describe('CardProduto, variante de loja', () => {
  test('mostra "R$ 529,00", "em até 10x de R$ 52,90 sem juros" e "R$ 497,26 à vista", como vieram', async () => {
    const wrapper = await montar()

    const preco = wrapper.get('.ts-preco')
    expect(texto(preco.get('.ts-preco__valor').text())).toBe('R$ 529,00')
    expect(texto(preco.get('.ts-preco__prazo .ts-preco__rotulo').text())).toBe(
      'em até 10x de R$ 52,90 sem juros',
    )
    expect(texto(preco.get('.ts-preco__vista > span').text())).toBe('R$ 497,26 à vista')
  })

  test('o rótulo do à vista é "6% de desconto em compras na loja"', async () => {
    const wrapper = await montar()

    expect(texto(wrapper.get('.ts-preco__vista .ts-preco__rotulo').text())).toBe(
      '6% de desconto em compras na loja',
    )
  })

  test('o botão é "Pedir no WhatsApp", com o link recebido e o nome acessível do produto', async () => {
    const wrapper = await montar()

    const botao = wrapper.get('.ts-card__acao a')
    expect(texto(botao.text())).toBe('Pedir no WhatsApp')
    expect(botao.attributes('href')).toBe(WHATSAPP)
    expect(botao.attributes('aria-label')).toBe(`Pedir ${NOME} pelo WhatsApp da loja`)
    expect(botao.classes()).toContain('ts-btn--whatsapp')
  })

  test('não há botão Comprar, selo de frete nem evento comprar', async () => {
    const wrapper = await montar()

    expect(wrapper.findAll('button').some((b) => b.text().includes('Comprar'))).toBe(false)
    expect(wrapper.find('.ts-btn--acao').exists()).toBe(false)
    expect(wrapper.find('.ts-selo-frete').exists()).toBe(false)
    await wrapper.get('.ts-card__acao a').trigger('click')
    expect(wrapper.emitted('comprar')).toBeUndefined()
  })

  test('o nome continua em h2, sem link para a página do produto no e-commerce', async () => {
    const wrapper = await montar()

    const h2 = wrapper.get('h2')
    expect(h2.text()).toBe(NOME)
    expect(h2.find('a').exists()).toBe(false)
  })

  test('sem a prop variante, o card do e-commerce não muda (Comprar e selo de frete)', async () => {
    const wrapper = await mountSuspended(CardProduto, { props: { produto: umProdutoResumo() } })

    expect(wrapper.find('h2 a').exists()).toBe(true)
    expect(wrapper.find('.ts-selo-frete').exists()).toBe(true)
    expect(wrapper.find('button.ts-btn--acao').text()).toBe('Comprar')
    expect(wrapper.text()).not.toContain('Pedir no WhatsApp')
  })
})
