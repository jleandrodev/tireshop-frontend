import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import {
  osBeneficiosDaHome,
  osItensDeSeguranca,
  umaPaginaInicial,
} from '../../domain/__fabricas__/pagina-inicial'
import { ICONE_PADRAO, iconeDaHome } from '../icones-da-home'
import BlocoBeneficios from './BlocoBeneficios.vue'
import BlocoEntrega from './BlocoEntrega.vue'
import BlocoSeguranca from './BlocoSeguranca.vue'

// T-0909 · REQ-09-05, REQ-09-08, REQ-09-11: os três blocos editoriais burros da Home.

const WHATSAPP = 'https://wa.me/554133172251'

function texto(valor: string): string {
  return valor.replace(/\s+/g, ' ').trim()
}

describe('BlocoBeneficios', () => {
  test('mostra 4 itens com ícone decorativo, título em H3 e texto; a seção tem o rótulo "Condições de compra"', async () => {
    const wrapper = await mountSuspended(BlocoBeneficios, {
      props: { itens: osBeneficiosDaHome() },
    })

    expect(wrapper.get('section').attributes('aria-label')).toBe('Condições de compra')
    const itens = wrapper.findAll('.ts-beneficio')
    expect(itens).toHaveLength(4)
    expect(itens[0]!.get('h3').text()).toBe('5% de desconto à vista')
    expect(itens[0]!.get('p').text()).toBe('No Pix, no boleto ou em 1x no cartão.')
    const icone = itens[0]!.get('.ts-beneficio__icone')
    expect(icone.attributes('aria-hidden')).toBe('true')
    expect(icone.get('use').attributes('href')).toBe('#i-badge-percent')
  })

  test('ícone desconhecido cai em um ícone padrão, sem erro', async () => {
    const wrapper = await mountSuspended(BlocoBeneficios, {
      props: { itens: [{ icone: 'foguete', titulo: 'Novo', texto: 'Texto' }] },
    })

    expect(iconeDaHome('foguete')).toBe(ICONE_PADRAO)
    expect(wrapper.get('use').attributes('href')).toBe(`#i-${ICONE_PADRAO}`)
  })

  test('com a lista vazia, o bloco não é renderizado', async () => {
    const wrapper = await mountSuspended(BlocoBeneficios, { props: { itens: [] } })

    expect(wrapper.find('section').exists()).toBe(false)
  })
  // T-2108 · REQ-21-03: na landing page, o título vira o H2 da seção, antes dos H3.
  test('com titulo, a seção ganha o H2 e o rótulo dele; sem, não há H2', async () => {
    const comTitulo = await mountSuspended(BlocoBeneficios, {
      props: { itens: osBeneficiosDaHome(), titulo: 'Por que comprar aqui' },
    })
    const semTitulo = await mountSuspended(BlocoBeneficios, {
      props: { itens: osBeneficiosDaHome() },
    })

    expect(comTitulo.get('h2').text()).toBe('Por que comprar aqui')
    expect(comTitulo.get('section').attributes('aria-label')).toBe('Por que comprar aqui')
    expect(semTitulo.find('h2').exists()).toBe(false)
  })
})

describe('BlocoEntrega', () => {
  test('mostra o H2 "Entrega em todo o Brasil" e 2 cartões, com títulos em H3', async () => {
    const wrapper = await mountSuspended(BlocoEntrega, {
      props: { opcoes: umaPaginaInicial().entrega },
    })

    expect(wrapper.get('h2').text()).toBe('Entrega em todo o Brasil')
    const titulos = wrapper.findAll('.ts-entrega__opcao h3').map((h3) => h3.text())
    expect(titulos).toEqual(['No seu endereço', 'Em uma oficina conveniada'])
    const icones = wrapper.findAll('.ts-entrega__opcao use').map((u) => u.attributes('href'))
    expect(icones).toEqual(['#i-house', '#i-wrench'])
  })

  test('com a lista vazia, o bloco não é renderizado', async () => {
    const wrapper = await mountSuspended(BlocoEntrega, { props: { opcoes: [] } })

    expect(wrapper.find('section').exists()).toBe(false)
  })
})

describe('BlocoSeguranca', () => {
  test('mostra o H2 "Compre com segurança", 4 itens e o botão "Falar no WhatsApp" com o link recebido', async () => {
    const wrapper = await mountSuspended(BlocoSeguranca, {
      props: { itens: osItensDeSeguranca(), hrefWhatsapp: WHATSAPP },
    })

    expect(wrapper.get('h2').text()).toBe('Compre com segurança')
    const itens = wrapper.findAll('.ts-seguranca__item')
    expect(itens).toHaveLength(4)
    expect(itens[0]!.get('h3').text()).toBe('Nota fiscal e termo de garantia')
    expect(itens[0]!.get('use').attributes('href')).toBe('#i-file-text')
    const botao = wrapper.get('a.ts-btn--whatsapp')
    expect(texto(botao.text())).toBe('Falar no WhatsApp')
    expect(botao.attributes('href')).toBe(WHATSAPP)
  })

  test('com a lista vazia, o bloco não é renderizado', async () => {
    const wrapper = await mountSuspended(BlocoSeguranca, {
      props: { itens: [], hrefWhatsapp: WHATSAPP },
    })

    expect(wrapper.find('section').exists()).toBe(false)
  })
})

describe('nenhum dos três blocos tem H1', () => {
  test.each([
    ['BlocoBeneficios', BlocoBeneficios, { itens: osBeneficiosDaHome() }],
    ['BlocoEntrega', BlocoEntrega, { opcoes: umaPaginaInicial().entrega }],
    ['BlocoSeguranca', BlocoSeguranca, { itens: osItensDeSeguranca(), hrefWhatsapp: WHATSAPP }],
  ] as const)('%s', async (_nome, componente, props) => {
    const wrapper = await mountSuspended(componente as never, { props: props as never })

    expect(wrapper.find('section').exists()).toBe(true)
    expect(wrapper.find('h1').exists()).toBe(false)
  })
})
