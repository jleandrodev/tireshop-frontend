import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { rotas } from '#layers/shared'
import { umProduto } from '../../domain/__fabricas__/produto'
import CabecaProduto from './CabecaProduto.vue'

// T-0419 · REQ-04-04, REQ-04-22: título, nota e selos dentro do cartão de compra.

function texto(valor: string): string {
  return valor.replace(/\s+/g, ' ').trim()
}

describe('CabecaProduto', () => {
  test('o nome do produto está em um h1, dentro de ts-compra__cabeca', async () => {
    const produto = umProduto()
    const wrapper = await mountSuspended(CabecaProduto, { props: { produto } })

    expect(wrapper.get('header.ts-compra__cabeca h1').text()).toBe(produto.nome)
  })

  test('mostra "Hankook", com link para a categoria da marca, e "Cód. 3084"', async () => {
    const wrapper = await mountSuspended(CabecaProduto, { props: { produto: umProduto() } })

    const marca = wrapper.get('.ts-produto__marca a')
    expect(marca.text()).toBe('Hankook')
    expect(marca.attributes('href')).toBe(rotas.categoria('hankook'))
    expect(wrapper.get('.ts-produto__marca').text()).toContain('Cód. 3084')
  })

  test('as estrelas são um link para #avaliacoes-produto, com o rótulo e o texto da nota', async () => {
    const wrapper = await mountSuspended(CabecaProduto, { props: { produto: umProduto() } })

    const link = wrapper.get('a.ts-produto__nota')
    expect(link.attributes('href')).toBe('#avaliacoes-produto')
    expect(link.get('.ts-estrelas').attributes('aria-label')).toBe(
      'Nota 4,9 de 5, em 31 avaliações',
    )
    expect(texto(link.get('.ts-num').text())).toBe('4,9 (31 avaliações)')
  })

  test('sem avaliação, não há estrelas nem link', async () => {
    const wrapper = await mountSuspended(CabecaProduto, {
      props: { produto: umProduto({ nota: undefined, totalAvaliacoes: undefined }) },
    })

    expect(wrapper.find('.ts-produto__nota').exists()).toBe(false)
    expect(wrapper.find('.ts-estrelas').exists()).toBe(false)
  })

  test('o selo "Original do Hyundai i30 e VW Golf" só aparece com originalDe', async () => {
    const com = await mountSuspended(CabecaProduto, { props: { produto: umProduto() } })
    const sem = await mountSuspended(CabecaProduto, {
      props: { produto: umProduto({ originalDe: undefined }) },
    })

    expect(texto(com.get('.ts-selo--original').text())).toBe('Original do Hyundai i30 e VW Golf')
    expect(sem.find('.ts-selo--original').exists()).toBe(false)
  })

  test('a frase dos índices só aparece com os dois índices', async () => {
    const com = await mountSuspended(CabecaProduto, { props: { produto: umProduto() } })
    const sem = await mountSuspended(CabecaProduto, {
      props: { produto: umProduto({ indiceVelocidade: undefined }) },
    })

    expect(com.get('.ts-produto__indices').text()).toBe(
      'Índice 91V: até 615 kg por pneu e 240 km/h',
    )
    expect(sem.find('.ts-produto__indices').exists()).toBe(false)
  })

  test('não mostra a garantia', async () => {
    const wrapper = await mountSuspended(CabecaProduto, { props: { produto: umProduto() } })

    expect(wrapper.text()).not.toContain('defeitos de fabricação')
  })
})
