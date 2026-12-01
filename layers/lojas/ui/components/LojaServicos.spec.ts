import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { umaLoja } from '../../domain/__fabricas__/loja'
import LojaCondicoes from './LojaCondicoes.vue'
import LojaServicos from './LojaServicos.vue'

// T-1222 · REQ-12-15, REQ-12-18: os serviços com foto e as condições da loja de Curitiba.

describe('LojaServicos', () => {
  test('mostra o título "Serviços da loja de Curitiba" em h2 e 11 serviços', async () => {
    const wrapper = await mountSuspended(LojaServicos, { props: { loja: umaLoja() } })

    expect(wrapper.get('h2').text()).toBe('Serviços da loja de Curitiba')
    expect(wrapper.findAll('li.ts-servico')).toHaveLength(11)
  })

  test('cada serviço tem o nome em h3 e o texto', async () => {
    const wrapper = await mountSuspended(LojaServicos, { props: { loja: umaLoja() } })

    const nomes = wrapper.findAll('.ts-servico h3').map((h3) => h3.text())
    expect(nomes).toContain('Check-up')
    expect(nomes).toContain('Montagem de pneus')
    for (const servico of wrapper.findAll('li.ts-servico')) {
      expect(servico.find('.ts-servico__corpo p').text().length).toBeGreaterThan(0)
    }
  })

  test('a foto é decorativa, com width, height e lazy; serviço sem foto ou sem texto não quebra', async () => {
    const wrapper = await mountSuspended(LojaServicos, {
      props: { loja: umaLoja({ servicos: [...umaLoja().servicos, { nome: 'Calibragem' }] }) },
    })

    const fotos = wrapper.findAll('.ts-servico img')
    expect(fotos).toHaveLength(11)
    for (const foto of fotos) {
      expect(foto.attributes('alt')).toBe('')
      expect(foto.attributes('width')).toBeTruthy()
      expect(foto.attributes('height')).toBeTruthy()
      expect(foto.attributes('loading')).toBe('lazy')
    }
    const ultimo = wrapper.findAll('li.ts-servico').at(-1)!
    expect(ultimo.get('h3').text()).toBe('Calibragem')
    expect(ultimo.find('img').exists()).toBe(false)
    expect(ultimo.find('p').exists()).toBe(false)
  })

  test('com a lista vazia, não renderiza nada', async () => {
    const wrapper = await mountSuspended(LojaServicos, {
      props: { loja: umaLoja({ servicos: [] }) },
    })

    expect(wrapper.find('section').exists()).toBe(false)
  })
})

describe('LojaCondicoes', () => {
  test('mostra 3 cartões, cada um com o título e o texto', async () => {
    const wrapper = await mountSuspended(LojaCondicoes, { props: { loja: umaLoja() } })

    const secao = wrapper.get('section')
    expect(secao.attributes('aria-label')).toBe('Condições da loja')
    expect(secao.get('ul').classes()).toEqual(['ts-vantagens', 'ts-vantagens--3'])
    expect(wrapper.findAll('li strong').map((s) => s.text())).toEqual([
      '10x sem juros no cartão',
      '6% de desconto à vista',
      'Instalação na hora',
    ])
    expect(wrapper.findAll('li span').map((s) => s.text())).toEqual([
      'Condição da loja física.',
      'Em compras na loja.',
      'Montagem, alinhamento e balanceamento no mesmo lugar.',
    ])
  })

  test('a chave de ícone vira um ícone do sprite; chave desconhecida usa o padrão', async () => {
    const wrapper = await mountSuspended(LojaCondicoes, {
      props: {
        loja: umaLoja({
          condicoes: [
            ...umaLoja().condicoes,
            { icone: 'foguete', titulo: 'Atendimento rápido', texto: 'Sem fila.' },
          ],
        }),
      },
    })

    expect(wrapper.findAll('li use').map((use) => use.attributes('href'))).toEqual([
      '#i-credit-card',
      '#i-badge-percent',
      '#i-wrench',
      '#i-shield-check',
    ])
  })

  test('o texto das condições não contém "cobrimos qualquer oferta"', async () => {
    const wrapper = await mountSuspended(LojaCondicoes, { props: { loja: umaLoja() } })

    expect(wrapper.text().toLowerCase()).not.toContain('cobrimos qualquer oferta')
  })

  test('com a lista vazia, não renderiza nada', async () => {
    const wrapper = await mountSuspended(LojaCondicoes, {
      props: { loja: umaLoja({ condicoes: [] }) },
    })

    expect(wrapper.find('section').exists()).toBe(false)
  })
})
