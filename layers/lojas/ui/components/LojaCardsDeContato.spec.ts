import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { umaLoja, umaLojaDeNovoHamburgo } from '../../domain/__fabricas__/loja'
import LojaCardsDeContato from './LojaCardsDeContato.vue'

// T-1220 · REQ-12-13, REQ-12-21: endereço, horário, telefone e orçamento, logo abaixo da abertura.
// Colunas por tamanho de tela: e2e (T-1226 e T-1228).

function texto(valor: string): string {
  return valor.replace(/\s+/g, ' ').trim()
}

function montar(loja = umaLoja()) {
  return mountSuspended(LojaCardsDeContato, { props: { loja } })
}

describe('LojaCardsDeContato', () => {
  test('renderiza 4 cards: Endereço, Horário, Telefone e WhatsApp e Orçamento', async () => {
    const wrapper = await montar()

    const cards = wrapper.findAll('.ts-loja-info__card')
    expect(cards).toHaveLength(4)
    expect(wrapper.findAll('.ts-loja-info__rotulo').map((r) => texto(r.text()))).toEqual([
      'Endereço',
      'Horário',
      'Telefone e WhatsApp',
      'Orçamento',
    ])
  })

  test('o card de endereço tem "Como chegar", para o link do mapa', async () => {
    const wrapper = await montar()

    const endereco = wrapper.findAll('.ts-loja-info__card')[0]!
    expect(texto(endereco.get('address').text())).toBe('Rua Westphalen, 2880Curitiba/PR')
    const comoChegar = endereco.get('a.ts-btn')
    expect(texto(comoChegar.text())).toBe('Como chegar')
    expect(comoChegar.attributes('href')).toBe('https://goo.gl/maps/JVwDw5Xw4fx')
  })

  test('o card de horário mostra as duas linhas, uma por linha', async () => {
    const wrapper = await montar()

    const valor = wrapper.findAll('.ts-loja-info__card')[1]!.get('.ts-loja-info__valor')
    expect(valor.findAll('br')).toHaveLength(1)
    expect(valor.text()).toContain('Segunda a Sexta das 08:00 às 18:00')
    expect(valor.text()).toContain('Sábado das 08:00 às 12:00')
  })

  test('em Novo Hamburgo o card de telefone mostra só "(51) 3593-8888"', async () => {
    const wrapper = await montar(umaLojaDeNovoHamburgo())

    const valor = wrapper.findAll('.ts-loja-info__card')[2]!.get('.ts-loja-info__valor')
    expect(texto(valor.text())).toBe('(51) 3593-8888')
  })

  test('em Curitiba mostra o telefone e os dois WhatsApps', async () => {
    const wrapper = await montar()

    const links = wrapper.findAll('.ts-loja-info__card')[2]!.findAll('a')
    expect(links.map((a) => texto(a.text()))).toEqual([
      '(41) 3333-1777',
      'WhatsApp (41) 98481-6579',
      'WhatsApp (41) 99155-8619',
    ])
    expect(links[0]!.attributes('href')).toBe('tel:+554133331777')
    expect(links[2]!.attributes('href')).toBe('https://wa.me/5541991558619')
  })

  test('o card de orçamento convida sem compromisso e tem "Solicite um orçamento"', async () => {
    const wrapper = await montar()

    const orcamento = wrapper.findAll('.ts-loja-info__card')[3]!
    expect(orcamento.text()).toContain('Peça um orçamento sem compromisso.')
    const botao = orcamento.get('a.ts-btn')
    expect(texto(botao.text())).toBe('Solicite um orçamento')
    expect(botao.attributes('href')).toBe('https://www.tireshop.com.br/Lojas/Curitiba/Orcamento')
  })

  test('o texto não contém "cobrimos qualquer oferta" nem "loja online"', async () => {
    const wrapper = await montar()

    const conteudo = wrapper.text().toLowerCase()
    expect(conteudo).not.toContain('cobrimos qualquer oferta')
    expect(conteudo).not.toContain('loja online')
  })

  test('a seção tem o nome "Endereço, horário, telefone e orçamento"', async () => {
    const wrapper = await montar()

    expect(wrapper.find('section').attributes('aria-label')).toBe(
      'Endereço, horário, telefone e orçamento',
    )
  })
})
