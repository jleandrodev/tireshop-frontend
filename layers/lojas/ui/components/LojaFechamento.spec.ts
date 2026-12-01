import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { umaLoja, umaLojaDeNovoHamburgo } from '../../domain/__fabricas__/loja'
import LojaFechamento from './LojaFechamento.vue'

// T-1225 · REQ-12-19 (CA-12-11): o texto da liveSEO (Curitiba) ou o FAQ da loja (Novo Hamburgo),
// nunca os dois.

function texto(valor: string): string {
  return valor.replace(/\s+/g, ' ').trim()
}

function montar(loja = umaLoja()) {
  return mountSuspended(LojaFechamento, { props: { loja } })
}

describe('LojaFechamento', () => {
  test('com Curitiba, mostra o texto de apoio com o título em h2 e "Ler mais", sem acordeão', async () => {
    const wrapper = await montar()

    expect(wrapper.get('h2').text()).toBe('TireShop Auto Center: a sua loja de pneus em Curitiba')
    expect(wrapper.get('.ts-seo button').text()).toBe('Ler mais')
    expect(wrapper.find('.ts-faq').exists()).toBe(false)
  })

  test('com Novo Hamburgo, mostra "Perguntas sobre a loja", 4 perguntas e a frase da equipe', async () => {
    const wrapper = await montar(umaLojaDeNovoHamburgo())

    expect(wrapper.get('h2').text()).toBe('Perguntas sobre a loja')
    expect(wrapper.findAll('.ts-faq__item')).toHaveLength(4)
    expect(texto(wrapper.get('.ts-faq-grade__lado p').text())).toBe(
      'Não achou a resposta? Fale com a equipe de Novo Hamburgo pelo WhatsApp.',
    )
    expect(wrapper.find('.ts-seo').exists()).toBe(false)
  })

  test('no FAQ, o botão do WhatsApp mostra "(51) 3593-8888" e aponta para o WhatsApp da loja', async () => {
    const wrapper = await montar(umaLojaDeNovoHamburgo())

    const botao = wrapper.get('.ts-faq-grade__lado a.ts-btn--whatsapp')
    expect(texto(botao.text())).toBe('(51) 3593-8888')
    expect(botao.attributes('href')).toBe('https://wa.me/555135938888')
  })

  test('sem texto e sem perguntas, não renderiza nada', async () => {
    const wrapper = await montar(umaLoja({ textoApoio: undefined, faq: [] }))

    expect(wrapper.find('section').exists()).toBe(false)
  })

  test('nunca mostra os dois: com texto e perguntas, só o texto', async () => {
    const wrapper = await montar(umaLoja())

    expect(umaLoja().faq.length).toBeGreaterThan(0)
    expect(wrapper.findAll('section')).toHaveLength(1)
    expect(wrapper.find('.ts-faq').exists()).toBe(false)
  })
})
