import { describe, expect, test } from 'vitest'
import { umHubDeLojas } from '../domain/__fabricas__/loja'
import { metadadosDoHub, migalhasDoHub } from './metadados-do-hub'

// T-1207 · REQ-12-07 (ADR 0011): os metadados do hub de lojas (`lojas.json`).

const ORIGEM = 'https://www.tireshop.com.br'

type Bloco = {
  '@type': string
  itemListElement?: { position: number; name: string; item?: string }[]
  mainEntity?: { name: string }[]
}

function blocos(hub = umHubDeLojas()): Bloco[] {
  return metadadosDoHub(hub, ORIGEM).jsonLd as Bloco[]
}

describe('metadadosDoHub', () => {
  test('o título é "Lojas Físicas TireShop: Pneus e Serviços Automotivos" e a descrição vem de seo', () => {
    const metadados = metadadosDoHub(umHubDeLojas(), ORIGEM)

    expect(metadados.titulo).toBe('Lojas Físicas TireShop: Pneus e Serviços Automotivos')
    expect(metadados.descricao).toMatch(/^Conheça as lojas físicas TireShop/)
    expect(metadados.robots).toBe('index, follow')
  })

  test('a canônica é a URL absoluta de rotas.lojas()', () => {
    expect(metadadosDoHub(umHubDeLojas(), ORIGEM).canonica).toBe(`${ORIGEM}/lojas`)
  })

  test('as migalhas são Home e "Lojas físicas"; gera BreadcrumbList com as duas', () => {
    expect(migalhasDoHub()).toEqual([
      { rotulo: 'Home', href: '/' },
      { rotulo: 'Lojas físicas', href: null },
    ])
    const [breadcrumb] = blocos()
    expect(breadcrumb?.['@type']).toBe('BreadcrumbList')
    expect(breadcrumb?.itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${ORIGEM}/` },
      { '@type': 'ListItem', position: 2, name: 'Lojas físicas' },
    ])
  })

  test('gera FAQPage com as 8 perguntas, começando por "Onde estão localizadas as lojas físicas TireShop?"', () => {
    const [, faq] = blocos()

    expect(faq?.['@type']).toBe('FAQPage')
    expect(faq?.mainEntity).toHaveLength(8)
    expect(faq?.mainEntity?.[0]?.name).toBe('Onde estão localizadas as lojas físicas TireShop?')
  })

  test('sem perguntas, não gera FAQPage', () => {
    const tipos = blocos(umHubDeLojas({ faq: [] })).map((bloco) => bloco['@type'])

    expect(tipos).toEqual(['BreadcrumbList'])
  })
})
