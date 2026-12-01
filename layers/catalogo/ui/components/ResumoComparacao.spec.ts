import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { osProdutosDaComparacao, um3084ParaComparar } from '../../domain/__fabricas__/comparacao'
import { resumoDaComparacao } from '../../domain/resumo-da-comparacao'
import ResumoComparacao from './ResumoComparacao.vue'

// T-0813 · REQ-08-13: o acordeão "Para decidir", sobre o resumo dos três de
// `produtos-comparar.json` (calculado pelo domínio, como o `useComparacao` faz).

function sem(texto: string): string {
  return texto.replace(/\s+/g, ' ').trim()
}

function montar(produtos = osProdutosDaComparacao()) {
  return mountSuspended(ResumoComparacao, {
    props: { resumo: resumoDaComparacao(produtos) },
  })
}

describe('ResumoComparacao', () => {
  test('há o H2 "Para decidir" e duas perguntas em H3, cada uma com um botão', async () => {
    const wrapper = await montar()

    expect(wrapper.find('h2').text()).toBe('Para decidir')
    const perguntas = wrapper.findAll('h3')
    expect(perguntas.map((h3) => h3.find('button').text())).toEqual([
      'Qual escolher?',
      'Como ler esta tabela',
    ])
  })

  test('"Qual escolher?" lista menor preço, melhor avaliado e maior índice de carga, com o nome e o valor', async () => {
    const wrapper = await montar()

    const itens = wrapper.findAll('.ts-comparar__resumo-lista li').map((li) => sem(li.text()))
    expect(itens).toEqual([
      'Menor preço: Pneu Firestone F-700+ 225/45 R17 91W (R$ 445,55 à vista)',
      'Melhor avaliado: Pneu Hankook Ventus Prime 2 K115 225/45 R17 91V (Pneu Original Hyundai i30 e VW Golf) (4,9 de 5)',
      'Maior índice de carga: Pneu Hankook Ventus Prime 2 K115 225/45 R17 91V (Pneu Original Hyundai i30 e VW Golf) (até 615 kg)',
    ])
  })

  test('mostra a nota "Resumo ilustrativo, calculado só sobre os pneus escolhidos."', async () => {
    const wrapper = await montar()

    expect(wrapper.find('.ts-comparar__nota').text()).toBe(
      'Resumo ilustrativo, calculado só sobre os pneus escolhidos.',
    )
  })

  test('"Como ler esta tabela" explica o realce, o treadwear, a tração, a temperatura e os índices do manual', async () => {
    const wrapper = await montar()

    const texto = sem(wrapper.find('#comp-como-ler').text())
    expect(texto).toContain('A célula realçada é o melhor valor da linha')
    expect(texto).toContain('Treadwear é o índice de durabilidade')
    expect(texto).toContain('Tração (de AA a C)')
    expect(texto).toContain('temperatura (de A a C)')
    expect(texto).toContain('os índices de carga e velocidade do manual')
  })

  test('os dois itens abrem e fecham pelo teclado, com aria-expanded', async () => {
    const wrapper = await montar()

    const [qual, comoLer] = wrapper.findAll('button.ts-faq__botao')
    expect(qual!.attributes('aria-expanded')).toBe('true')
    expect(comoLer!.attributes('aria-expanded')).toBe('false')

    await comoLer!.trigger('keydown', { key: 'Enter' })
    await qual!.trigger('keydown', { key: ' ' })

    expect(comoLer!.attributes('aria-expanded')).toBe('true')
    expect(wrapper.find('#comp-como-ler').attributes('hidden')).toBeUndefined()
    expect(qual!.attributes('aria-expanded')).toBe('false')
    expect(wrapper.find('#comp-qual').attributes('hidden')).toBeDefined()
  })

  test('com o resumo vazio, o componente não é renderizado', async () => {
    const wrapper = await montar([um3084ParaComparar()])

    expect(wrapper.find('section').exists()).toBe(false)
    expect(wrapper.text()).toBe('')
  })
})
