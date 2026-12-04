import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import VitrineProdutos from './VitrineProdutos.vue'

// T-1506 · REQ-15-02: o estado vazio de uma marca sem pneu não é o de "filtros sem resultado".

const vazio = { estado: 'vazio' as const, lista: null, erro: null }

describe('VitrineProdutos: vazio', () => {
  test('marca sem pneus diz o nome dela e leva ao WhatsApp, sem "Limpar os filtros"', async () => {
    const wrapper = await mountSuspended(VitrineProdutos, {
      props: { ...vazio, marcaSemProdutos: 'Pirelli', hrefDoWhatsapp: 'https://wa.me/55' },
    })

    expect(wrapper.get('h2').text()).toBe('Ainda não há pneus Pirelli no site')
    expect(wrapper.get('a.ts-btn--whatsapp').attributes('href')).toBe('https://wa.me/55')
    expect(wrapper.find('button').exists()).toBe(false)
  })

  test('filtro sem resultado continua oferecendo limpar', async () => {
    const wrapper = await mountSuspended(VitrineProdutos, { props: vazio })

    await wrapper.get('button').trigger('click')

    expect(wrapper.get('h2').text()).toBe('Nenhum pneu com esses filtros')
    expect(wrapper.emitted('limpar')).toHaveLength(1)
  })
})
