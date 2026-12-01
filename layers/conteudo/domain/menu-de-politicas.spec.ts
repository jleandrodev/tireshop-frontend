import { describe, expect, test } from 'vitest'
import { osResumosDePoliticas } from './__fabricas__/politica'
import { menuDePoliticas } from './menu-de-politicas'

// T-1002 · REQ-10-02: o menu marca um item, e só um.

describe('menuDePoliticas', () => {
  test('com os 8 resumos e o slug trocas-e-devolucoes, só "Trocas e Devoluções" sai ativo', () => {
    const menu = menuDePoliticas(osResumosDePoliticas(), 'trocas-e-devolucoes')

    expect(menu).toHaveLength(8)
    expect(menu.filter((item) => item.ativo).map((item) => item.rotuloMenu)).toEqual([
      'Trocas e Devoluções',
    ])
  })

  test('mantém a ordem recebida: "Prazo de Entrega" primeiro, "Perguntas Frequentes" por último', () => {
    const menu = menuDePoliticas(osResumosDePoliticas(), 'garantia')

    expect(menu[0]?.rotuloMenu).toBe('Prazo de Entrega')
    expect(menu.at(-1)?.rotuloMenu).toBe('Perguntas Frequentes')
  })

  test('com um slug que não está na lista, nenhum item fica ativo', () => {
    expect(menuDePoliticas(osResumosDePoliticas(), 'nao-existe').some((item) => item.ativo)).toBe(
      false,
    )
  })

  test('cada item leva slug, rótulo e ícone', () => {
    const menu = menuDePoliticas(osResumosDePoliticas(), 'garantia')

    expect(menu.slice(0, 3)).toEqual([
      { slug: 'prazo-de-entrega', rotuloMenu: 'Prazo de Entrega', icone: 'truck', ativo: false },
      {
        slug: 'formas-de-pagamento',
        rotuloMenu: 'Formas de Pagamento',
        icone: 'credit-card',
        ativo: false,
      },
      { slug: 'garantia', rotuloMenu: 'Política de Garantia', icone: 'shield-check', ativo: true },
    ])
  })

  test('lista vazia devolve lista vazia', () => {
    expect(menuDePoliticas([], 'garantia')).toEqual([])
  })
})
