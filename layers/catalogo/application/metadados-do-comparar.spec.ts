import { describe, expect, test } from 'vitest'
import { metadadosDoComparar, MIGALHAS_DO_COMPARAR } from './metadados-do-comparar'

// T-0814 · REQ-08-16: título, descrição, canônica sem `?p` e `noindex` com escolha.

const ORIGEM = 'https://www.tireshop.com.br'

describe('metadadosDoComparar', () => {
  test('título "Comparar pneus | TireShop" e a descrição do protótipo', () => {
    const metadados = metadadosDoComparar({ origem: ORIGEM, comEscolha: false })

    expect(metadados.titulo).toBe('Comparar pneus | TireShop')
    expect(metadados.descricao).toMatch(/^Compare de 2 a 4 pneus lado a lado/)
  })

  test('a canônica é /comparar, sem ?p, com ou sem escolha', () => {
    expect(metadadosDoComparar({ origem: ORIGEM, comEscolha: true }).canonica).toBe(
      'https://www.tireshop.com.br/comparar',
    )
    expect(metadadosDoComparar({ origem: ORIGEM, comEscolha: false }).canonica).toBe(
      'https://www.tireshop.com.br/comparar',
    )
  })

  test('com ?p, noindex, follow; sem, index, follow', () => {
    expect(metadadosDoComparar({ origem: ORIGEM, comEscolha: true }).robots).toBe('noindex, follow')
    expect(metadadosDoComparar({ origem: ORIGEM, comEscolha: false }).robots).toBe('index, follow')
  })

  test('as migalhas são Home › Comparar pneus, também no BreadcrumbList', () => {
    const metadados = metadadosDoComparar({ origem: ORIGEM, comEscolha: false })

    expect(MIGALHAS_DO_COMPARAR).toEqual([{ rotulo: 'Comparar pneus', href: null }])
    expect(metadados.jsonLd).toHaveLength(1)
    expect(JSON.stringify(metadados.jsonLd[0])).toContain('"BreadcrumbList"')
    expect(JSON.stringify(metadados.jsonLd[0])).toContain('Comparar pneus')
  })
})
