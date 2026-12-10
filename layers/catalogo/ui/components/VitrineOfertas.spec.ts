import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { erroDeRede } from '#layers/shared'
import { umProdutoResumo } from '../../domain/__fabricas__/produto'
import type { ErroDeCatalogo } from '../../domain/portas'
import type { EstadoDasOfertas } from '../composables/use-ofertas'
import VitrineOfertas from './VitrineOfertas.vue'

// T-0908 · REQ-09-04: a seção "Ofertas da semana" da Home.

const CODIGOS = ['3084', '4589', '3016', '2648', '4368', '2715', '4360', '2786']

function montar(
  props: Partial<{
    estado: EstadoDasOfertas
    produtos: ReturnType<typeof umProdutoResumo>[]
    erro: ErroDeCatalogo | null
    hrefTodas: string | null
    titulo: string
    intro: string | null
    rotuloTodas: string
    ancora: string
  }> = {},
) {
  return mountSuspended(VitrineOfertas, {
    props: {
      estado: 'sucesso',
      produtos: CODIGOS.map((id) => umProdutoResumo({ id })),
      erro: null,
      hrefTodas: '/c/pneus-para-carros',
      ...props,
    },
  })
}

describe('VitrineOfertas', () => {
  test('há uma section com o H2 "Ofertas da semana" e a introdução', async () => {
    const wrapper = await montar()

    const secao = wrapper.get('section#ofertas')
    expect(secao.get('h2.ts-secao__titulo').text()).toBe('Ofertas da semana')
    expect(secao.get('.ts-secao__intro').text()).toContain('Preços com o desconto já aplicado')
    expect(wrapper.find('h1').exists()).toBe(false)
  })

  test('com 8 produtos, renderiza 8 CardProduto na ordem recebida, na grade ts-grade-produtos', async () => {
    const wrapper = await montar()

    const cards = wrapper.findAll('.ts-grade-produtos > .ts-card')
    expect(cards).toHaveLength(8)
    const links = cards.map((card) => card.get('.ts-card__nome a').attributes('href'))
    expect(links.map((href) => href?.split('/')[2])).toEqual(CODIGOS)
  })

  test('o comprar de um card é repassado com o código do produto', async () => {
    const wrapper = await montar()

    await wrapper.findAll('.ts-card')[2]!.get('button.ts-card__acao').trigger('click')

    expect(wrapper.emitted('comprar')).toEqual([['3016']])
  })

  test('carregando, mostra 8 esqueletos de card', async () => {
    const wrapper = await montar({ estado: 'carregando', produtos: [] })

    const grade = wrapper.get('.ts-grade-produtos')
    expect(grade.attributes('aria-busy')).toBe('true')
    expect(grade.findAll('.ts-esqueleto')).toHaveLength(8)
    expect(wrapper.find('.ts-card').exists()).toBe(false)
  })

  test('em erro, mostra a mensagem com "Tentar de novo" e emite tentar-de-novo', async () => {
    const wrapper = await montar({
      estado: 'erro',
      produtos: [],
      erro: erroDeRede('a API respondeu 500'),
    })

    expect(wrapper.find('.ts-grade-produtos').exists()).toBe(false)
    const botao = wrapper.get('.ts-estado-erro button')
    expect(botao.text()).toBe('Tentar de novo')
    await botao.trigger('click')
    expect(wrapper.emitted('tentar-de-novo')).toHaveLength(1)
  })

  test('sem produtos, a seção não é renderizada', async () => {
    const wrapper = await montar({ estado: 'vazio', produtos: [] })

    expect(wrapper.find('section').exists()).toBe(false)
  })

  test('o link "Ver todas as promoções" recebe o destino por props', async () => {
    const wrapper = await montar({ hrefTodas: '/c/pneus-para-carros' })

    const link = wrapper.get('a.ts-link')
    expect(link.text()).toBe('Ver todas as promoções')
    expect(link.attributes('href')).toBe('/c/pneus-para-carros')
  })

  // T-2107 · REQ-21-07: a vitrine da landing page leva título, introdução, link e âncora próprios.
  test('com titulo, intro, rotuloTodas e ancora, a seção usa os textos e o id recebidos', async () => {
    const wrapper = await montar({
      titulo: 'Pneus aro 17 em destaque',
      intro: null,
      rotuloTodas: 'Ver todos os pneus aro 17',
      hrefTodas: '/c/carros-aro-17',
      ancora: 'vitrine-3',
    })

    const secao = wrapper.get('section#vitrine-3')
    expect(secao.attributes('aria-labelledby')).toBe('t-vitrine-3')
    expect(secao.get('h2#t-vitrine-3').text()).toBe('Pneus aro 17 em destaque')
    expect(secao.find('.ts-secao__intro').exists()).toBe(false)
    expect(secao.get('a.ts-link').text()).toBe('Ver todos os pneus aro 17')
  })

  test('hrefTodas null tira o link "ver todos"', async () => {
    expect((await montar({ hrefTodas: null })).find('a.ts-link').exists()).toBe(false)
  })
})
