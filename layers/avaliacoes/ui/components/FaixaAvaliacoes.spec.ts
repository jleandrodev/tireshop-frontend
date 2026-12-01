import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import {
  umaAvaliacao,
  umResumo,
  umResumoDaLojaComoDaApi,
  umResumoDoProdutoComoDaApi,
} from '../../domain/__fabricas__/avaliacao'
import FaixaAvaliacoes from './FaixaAvaliacoes.vue'

// T-0708 · REQ-07-02, REQ-07-03: a faixa mostra a nota e os depoimentos, inteira ou embutida.

function texto(valor: string): string {
  return valor.replace(/\s+/g, ' ').trim()
}

const LEGENDA_DO_PRODUTO = '31 avaliações de compras verificadas, pela Trustvox.'

describe('FaixaAvaliacoes', () => {
  test('na variante padrão há uma section com o H2 "O que dizem os clientes", "4,8" e "de 5"', async () => {
    const wrapper = await mountSuspended(FaixaAvaliacoes, {
      props: { resumo: umResumoDaLojaComoDaApi() },
    })

    const secao = wrapper.get('section')
    expect(secao.get('h2').text()).toBe('O que dizem os clientes')
    expect(secao.attributes('aria-labelledby')).toBe(secao.get('h2').attributes('id'))
    expect(wrapper.get('.ts-nota__valor').text()).toBe('4,8')
    expect(wrapper.get('.ts-nota__de').text()).toBe('de 5')
  })

  test('a legenda padrão é "Média de 12.400 avaliações de compras verificadas, pela Trustvox."', async () => {
    const wrapper = await mountSuspended(FaixaAvaliacoes, {
      props: { resumo: umResumoDaLojaComoDaApi() },
    })

    expect(texto(wrapper.get('.ts-nota').text())).toContain(
      'Média de 12.400 avaliações de compras verificadas, pela Trustvox.',
    )
  })

  test('na variante embutida não há section nem H2 próprios, e a legenda é a recebida', async () => {
    const wrapper = await mountSuspended(FaixaAvaliacoes, {
      props: {
        resumo: umResumoDoProdutoComoDaApi(),
        variante: 'embutida',
        legenda: LEGENDA_DO_PRODUTO,
      },
    })

    expect(wrapper.find('section').exists()).toBe(false)
    expect(wrapper.find('h2').exists()).toBe(false)
    expect(wrapper.classes()).toContain('ts-reputacao')
    expect(wrapper.get('.ts-nota__valor').text()).toBe('4,9')
    expect(wrapper.findAll('.ts-nota p').map((p) => texto(p.text()))).toEqual([
      '4,9 de 5',
      LEGENDA_DO_PRODUTO,
    ])
  })

  test('cada depoimento é um figure com as estrelas ("5 de 5 estrelas"), o texto em blockquote e o autor em figcaption', async () => {
    const wrapper = await mountSuspended(FaixaAvaliacoes, {
      props: { resumo: umResumoDoProdutoComoDaApi(), variante: 'embutida', legenda: 'x' },
    })

    const figuras = wrapper.findAll('figure.ts-depoimento')
    expect(figuras).toHaveLength(6)
    const primeira = figuras[0]!
    expect(primeira.get('.ts-estrelas').attributes()).toMatchObject({
      role: 'img',
      'aria-label': '5 de 5 estrelas',
    })
    expect(primeira.get('blockquote').text()).toBe(
      'Preço à vista com desconto no Pix compensou. Chegou em 3 dias.',
    )
    expect(primeira.get('figcaption').text()).toBe('Fernanda S., Caxias do Sul')
  })

  test('nota 4 desenha 4 estrelas cheias e 1 vazia, com o rótulo "4 de 5 estrelas"', async () => {
    const wrapper = await mountSuspended(FaixaAvaliacoes, {
      props: { resumo: umResumoDaLojaComoDaApi() },
    })

    const quarta = wrapper.findAll('figure.ts-depoimento')[3]!
    expect(quarta.get('.ts-estrelas').attributes('aria-label')).toBe('4 de 5 estrelas')
    expect(quarta.findAll('.ts-estrela--vazia')).toHaveLength(1)
    expect(quarta.get('figcaption').text()).toBe('Cliente de Porto Alegre')
  })

  test('com 6 destaques, o trilho tem 6 itens e o rótulo "Depoimentos"; as setas têm rótulo', async () => {
    const wrapper = await mountSuspended(FaixaAvaliacoes, {
      props: { resumo: umResumoDoProdutoComoDaApi(), variante: 'embutida', legenda: 'x' },
    })

    const trilho = wrapper.get('.ts-depoimentos .ts-carrossel__trilho')
    expect(trilho.attributes('aria-label')).toBe('Depoimentos')
    expect(trilho.attributes('tabindex')).toBe('0')
    expect(trilho.findAll(':scope > li')).toHaveLength(6)
    const setas = wrapper.findAll('.ts-carrossel__seta')
    expect(setas).toHaveLength(2)
    for (const seta of setas) expect(seta.attributes('aria-label')).toBeTruthy()
  })

  test('as estrelas da nota geral seguem estrelasCheias() e são decorativas', async () => {
    const wrapper = await mountSuspended(FaixaAvaliacoes, {
      props: { resumo: umResumo({ nota: 4.4 }), variante: 'embutida', legenda: 'x' },
    })

    const estrelas = wrapper.get('.ts-nota .ts-estrelas')
    expect(estrelas.attributes('aria-hidden')).toBe('true')
    expect(estrelas.attributes('role')).toBeUndefined()
    expect(estrelas.findAll('svg')).toHaveLength(5)
    expect(estrelas.findAll('.ts-estrela--vazia')).toHaveLength(1)
  })

  test('sem destaques, o carrossel não é renderizado', async () => {
    const wrapper = await mountSuspended(FaixaAvaliacoes, {
      props: { resumo: umResumo({ destaques: [] }) },
    })

    expect(wrapper.find('.ts-carrossel').exists()).toBe(false)
    expect(wrapper.find('.ts-nota').exists()).toBe(true)
  })

  test('o texto do depoimento é texto puro: HTML aparece escapado', async () => {
    const wrapper = await mountSuspended(FaixaAvaliacoes, {
      props: {
        resumo: umResumo({ destaques: [umaAvaliacao({ texto: '<b>ótimo</b>' })] }),
      },
    })

    expect(wrapper.find('blockquote b').exists()).toBe(false)
    expect(wrapper.get('blockquote').text()).toBe('<b>ótimo</b>')
  })
})
