import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { Contato } from '../../domain/contato'
import { umaLoja } from '../../domain/__fabricas__/loja'
import LojaMapa from './LojaMapa.vue'

// T-1224 · REQ-12-17 (RNF-03, ADR 0012): "Como chegar", com o mapa só depois do toque.

function texto(valor: string): string {
  return valor.replace(/\s+/g, ' ').trim()
}

function montar(loja = umaLoja()) {
  return mountSuspended(LojaMapa, { props: { loja } })
}

describe('LojaMapa', () => {
  test('mostra "Como chegar" em h2 e o endereço em address', async () => {
    const wrapper = await montar()

    expect(wrapper.get('h2').text()).toBe('Como chegar')
    expect(texto(wrapper.get('address').text())).toBe('Rua Westphalen, 2880Curitiba/PR')
  })

  test('com CNPJ (Ribeirão Preto), mostra a linha; com cnpj nulo, não', async () => {
    const comCnpj = await montar(umaLoja({ cnpj: '10.728.680/0001-18' }))
    expect(comCnpj.get('.ts-loja-mapa__cnpj').text()).toBe('CNPJ 10.728.680/0001-18')

    const semCnpj = await montar()
    expect(semCnpj.find('.ts-loja-mapa__cnpj').exists()).toBe(false)
  })

  test('"Abrir no Google Maps" aponta para o link do mapa, com rel="noopener"', async () => {
    const wrapper = await montar()

    const abrir = wrapper.get('.ts-loja-mapa__dados a.ts-btn')
    expect(texto(abrir.text())).toBe('Abrir no Google Maps')
    expect(abrir.attributes('href')).toBe('https://goo.gl/maps/JVwDw5Xw4fx')
    expect(abrir.attributes('rel')).toBe('noopener')
  })

  test('"Instagram da loja" só aparece quando há Instagram', async () => {
    const comInstagram = await montar()
    expect(comInstagram.get('.ts-loja-mapa__insta').attributes('href')).toBe(
      'https://www.instagram.com/tireshopcwb/',
    )

    const contato = Contato.criar({ telefone: '(41) 3333-1777', whatsapp: ['5541984816579'] })
    if (!contato.ok) throw new Error('contato de prova inválido')
    const semInstagram = await montar(umaLoja({ contato: contato.valor }))
    expect(semInstagram.find('.ts-loja-mapa__insta').exists()).toBe(false)
  })

  test('antes do toque não há iframe; depois, há um com o embed e o título da loja', async () => {
    const wrapper = await montar()
    expect(wrapper.find('iframe').exists()).toBe(false)

    await wrapper.get('.ts-mapa__capa button').trigger('click')

    const iframe = wrapper.get('iframe')
    expect(iframe.attributes('src')).toBe(umaLoja().mapa.embed)
    expect(iframe.attributes('title')).toBe('Mapa da TireShop Curitiba no Google Maps')
  })
})
