import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { BlocosDeTexto } from '#components'
import { umArtigo } from '../../domain/__fabricas__/blog'
import { sumarioDe } from '../../domain/texto-do-artigo'
import SumarioDoArtigo from './SumarioDoArtigo.vue'

// T-1616 · REQ-16-03
const itens = sumarioDe(umArtigo().corpo)

describe('SumarioDoArtigo', () => {
  test('as âncoras batem com os ids dos títulos do corpo', async () => {
    const corpo = await mountSuspended(BlocosDeTexto, {
      props: {
        blocos: umArtigo().corpo,
        ancoras: Object.fromEntries(itens.map((item) => [item.indice, item.ancora])),
      },
    })
    const sumario = await mountSuspended(SumarioDoArtigo, { props: { itens } })

    const ids = corpo.findAll('h2').map((h2) => `#${h2.attributes('id')}`)
    expect(sumario.findAll('a').map((a) => a.attributes('href'))).toEqual(ids)
    expect(ids).toEqual(['#profundidade-do-sulco', '#idade-do-pneu'])
  })

  test('o botão abre e fecha; tocar num item fecha', async () => {
    const wrapper = await mountSuspended(SumarioDoArtigo, { props: { itens } })
    const botao = wrapper.get('button')

    expect(botao.attributes('aria-expanded')).toBe('false')
    await botao.trigger('click')
    expect(botao.attributes('aria-expanded')).toBe('true')
    await wrapper.get('a').trigger('click')
    expect(botao.attributes('aria-expanded')).toBe('false')
  })

  test('com uma seção só, não há sumário', async () => {
    const wrapper = await mountSuspended(SumarioDoArtigo, { props: { itens: itens.slice(0, 1) } })

    expect(wrapper.find('nav').exists()).toBe(false)
  })
})
