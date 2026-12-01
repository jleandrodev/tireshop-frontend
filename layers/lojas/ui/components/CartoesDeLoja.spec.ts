import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { rotas } from '#layers/shared'
import { umaLojaResumo } from '../../domain/__fabricas__/loja'
import CartaoLoja from './CartaoLoja.vue'
import CartaoLojaHub from './CartaoLojaHub.vue'

// T-1213 · REQ-12-02, REQ-12-28 (spec 12, seção 6): os dois cartões de loja recebem um
// `LojaResumo` por props (a fábrica espelha `lojas.json`) e não buscam nada. Classes do protótipo,
// sem CSS novo.

function texto(valor: string): string {
  return valor.replace(/\s+/g, ' ').trim()
}

describe('CartaoLojaHub', () => {
  test('"Curitiba" e "PR" estão num h2, com link para a página da loja; a fachada é decorativa', async () => {
    const wrapper = await mountSuspended(CartaoLojaHub, { props: { loja: umaLojaResumo() } })

    const h2 = wrapper.find('h2')
    expect(texto(h2.text())).toBe('Curitiba PR')
    expect(h2.find('a').attributes('href')).toBe(rotas.loja('curitiba'))

    const foto = wrapper.find('a.ts-loja-hub__foto')
    expect(foto.attributes('tabindex')).toBe('-1')
    expect(foto.attributes('aria-hidden')).toBe('true')
    expect(foto.find('img').attributes('alt')).toBe('')
  })

  test('o endereço está em address, e o horário sai em uma linha', async () => {
    const wrapper = await mountSuspended(CartaoLojaHub, { props: { loja: umaLojaResumo() } })

    const endereco = wrapper.find('address')
    expect(endereco.text()).toContain('Rua Westphalen, 2880')
    expect(endereco.text()).toContain('Curitiba/PR')
    expect(wrapper.find('.ts-loja-hub__horario').text()).toBe(
      'Segunda a Sexta das 08:00 às 18:00 · Sábado das 08:00 às 12:00',
    )
  })

  test('mostra 6 serviços, mesmo quando a loja tem 19 (São Paulo)', async () => {
    const saoPaulo = umaLojaResumo({}, 'sao-paulo')
    const wrapper = await mountSuspended(CartaoLojaHub, { props: { loja: saoPaulo } })

    expect(saoPaulo.totalDeServicos()).toBe(19)
    expect(wrapper.findAll('.ts-loja-hub__servicos li')).toHaveLength(6)
  })

  test('WhatsApp com o número formatado, "Ver a loja" e "Como chegar" com rel="noopener"', async () => {
    const wrapper = await mountSuspended(CartaoLojaHub, { props: { loja: umaLojaResumo() } })

    const whatsapp = wrapper.find('a.ts-btn--whatsapp')
    expect(texto(whatsapp.text())).toBe('(41) 98481-6579')
    expect(whatsapp.attributes('href')).toBe('https://wa.me/5541984816579')

    const links = wrapper.findAll('.ts-loja-hub__acoes a')
    const verALoja = links.find((link) => texto(link.text()) === 'Ver a loja')
    expect(verALoja?.attributes('href')).toBe(rotas.loja('curitiba'))
    const comoChegar = links.find((link) => texto(link.text()) === 'Como chegar')
    expect(comoChegar?.attributes('href')).toBe('https://goo.gl/maps/JVwDw5Xw4fx')
    expect(comoChegar?.attributes('rel')).toBe('noopener')
  })
})

describe('CartaoLoja', () => {
  test('a foto tem o alt "Fachada da TireShop Curitiba", width, height e loading="lazy"', async () => {
    const wrapper = await mountSuspended(CartaoLoja, { props: { loja: umaLojaResumo() } })

    const foto = wrapper.find('img')
    expect(foto.attributes('alt')).toBe('Fachada da TireShop Curitiba')
    expect(foto.attributes('width')).toBe('525')
    expect(foto.attributes('height')).toBe('241')
    expect(foto.attributes('loading')).toBe('lazy')
  })

  test('cidade e UF num h3, o endereço em address e os dois horários em duas linhas', async () => {
    const wrapper = await mountSuspended(CartaoLoja, { props: { loja: umaLojaResumo() } })

    expect(texto(wrapper.find('h3').text())).toBe('Curitiba PR')
    expect(wrapper.find('address').text()).toBe('Rua Westphalen, 2880')
    const horario = wrapper.find('.ts-loja__horario')
    expect(horario.findAll('br')).toHaveLength(1)
    expect(horario.html()).toMatch(
      /Segunda a Sexta das 08:00 às 18:00<br>Sábado das 08:00 às 12:00/,
    )
  })

  test('o telefone é link para tel:+554133331777, e "Ver a loja" aponta para a página da loja', async () => {
    const wrapper = await mountSuspended(CartaoLoja, { props: { loja: umaLojaResumo() } })

    const telefone = wrapper.find('a.ts-loja__tel')
    expect(telefone.text()).toBe('(41) 3333-1777')
    expect(telefone.attributes('href')).toBe('tel:+554133331777')
    const botao = wrapper.find('a.ts-loja__btn')
    expect(texto(botao.text())).toBe('Ver a loja')
    expect(botao.attributes('href')).toBe(rotas.loja('curitiba'))
  })

  test('os dois recebem um LojaResumo por props e não buscam nada (sem fetch)', async () => {
    const original = globalThis.fetch
    let chamadas = 0
    globalThis.fetch = (async (...argumentos: Parameters<typeof fetch>) => {
      chamadas += 1
      return original(...argumentos)
    }) as typeof fetch
    try {
      await mountSuspended(CartaoLoja, { props: { loja: umaLojaResumo() } })
      await mountSuspended(CartaoLojaHub, { props: { loja: umaLojaResumo() } })
    } finally {
      globalThis.fetch = original
    }

    expect(chamadas).toBe(0)
  })
})
