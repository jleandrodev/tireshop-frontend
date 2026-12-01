import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { rotas } from '#layers/shared'
import { umaLoja, umaLojaDeNovoHamburgo } from '../../domain/__fabricas__/loja'
import LojaBotaoWhatsapp from './LojaBotaoWhatsapp.vue'
import LojaRodape from './LojaRodape.vue'

// T-1217 · REQ-12-20 (ADR 0009): o rodapé e o botão flutuante usam os contatos da loja, nunca os
// do e-commerce.

function texto(valor: string): string {
  return valor.replace(/\s+/g, ' ').trim()
}

describe('LojaRodape', () => {
  test('mostra "TireShop Autocenter Curitiba", o endereço em address e os dois horários', async () => {
    const wrapper = await mountSuspended(LojaRodape, { props: { loja: umaLoja() } })

    expect(wrapper.text()).toContain('TireShop Autocenter Curitiba')
    expect(texto(wrapper.find('address').text())).toBe('Rua Westphalen, 2880Curitiba/PR')
    expect(wrapper.find('address br').exists()).toBe(true)
    const horario = wrapper.find('.ts-rodapeloja__horario')
    expect(horario.text()).toContain('Segunda a Sexta das 08:00 às 18:00')
    expect(horario.text()).toContain('Sábado das 08:00 às 12:00')
  })

  test('com CNPJ (Ribeirão Preto), mostra a linha; com cnpj nulo, a linha não existe', async () => {
    const comCnpj = await mountSuspended(LojaRodape, {
      props: { loja: umaLoja({ cnpj: '10.728.680/0001-18' }) },
    })
    expect(comCnpj.find('.ts-rodapeloja__cnpj').text()).toBe('CNPJ 10.728.680/0001-18')

    const semCnpj = await mountSuspended(LojaRodape, { props: { loja: umaLoja() } })
    expect(semCnpj.find('.ts-rodapeloja__cnpj').exists()).toBe(false)
  })

  test('em Novo Hamburgo o número aparece uma vez; em Curitiba, o telefone e os dois WhatsApps', async () => {
    const novoHamburgo = await mountSuspended(LojaRodape, {
      props: { loja: umaLojaDeNovoHamburgo() },
    })
    const contatoNH = novoHamburgo.find('.ts-rodapeloja__contato')
    expect(texto(contatoNH.text())).toBe('(51) 3593-8888')
    expect(contatoNH.findAll('a')).toHaveLength(1)

    const curitiba = await mountSuspended(LojaRodape, { props: { loja: umaLoja() } })
    expect(texto(curitiba.find('.ts-rodapeloja__contato').text())).toBe(
      '(41) 3333-1777 · WhatsApp (41) 98481-6579 · WhatsApp (41) 99155-8619',
    )
  })

  test('o único link interno é "Política de Privacidade"', async () => {
    const wrapper = await mountSuspended(LojaRodape, { props: { loja: umaLoja() } })

    const internos = wrapper
      .findAll('a')
      .filter((a) => (a.attributes('href') ?? '').startsWith('/'))
    expect(internos.map((a) => [a.text(), a.attributes('href')])).toEqual([
      ['Política de Privacidade', rotas.politica('privacidade')],
    ])
  })

  test('não mostra o telefone do e-commerce', async () => {
    const wrapper = await mountSuspended(LojaRodape, { props: { loja: umaLoja() } })

    expect(wrapper.html()).not.toContain('3317-2251')
  })
})

describe('LojaBotaoWhatsapp', () => {
  test('aponta para o WhatsApp da loja, com o nome acessível da loja', async () => {
    const wrapper = await mountSuspended(LojaBotaoWhatsapp, { props: { loja: umaLoja() } })

    const botao = wrapper.find('a.ts-fab')
    expect(botao.attributes('href')).toBe('https://wa.me/5541984816579')
    expect(botao.attributes('aria-label')).toBe('Falar no WhatsApp da loja: (41) 98481-6579')
    expect(wrapper.html()).not.toContain('3317-2251')
  })
})
