import { describe, expect, test } from 'vitest'
import { umInstitucional } from '../domain/__fabricas__/institucional'
import { metadadosDoInstitucional } from './metadados-do-institucional'

// T-1103 · REQ-11-11: metadados do Sobre nós.

const ORIGEM = 'https://www.tireshop.com.br'

describe('metadadosDoInstitucional', () => {
  test('título e descrição vêm de seo', () => {
    const { metadados } = metadadosDoInstitucional(umInstitucional(), ORIGEM)

    expect(metadados.titulo).toBe('Sobre nós | TireShop')
    expect(
      metadados.descricao.startsWith(
        'A TireShop.com.br é uma das pioneiras no e-commerce de pneus no Brasil',
      ),
    ).toBe(true)
    expect(metadados.robots).toBe('index, follow')
  })

  test('a canônica é a URL absoluta de rotas.sobreNos()', () => {
    expect(metadadosDoInstitucional(umInstitucional(), ORIGEM).metadados.canonica).toBe(
      'https://www.tireshop.com.br/sobre-nos',
    )
  })

  test('as migalhas, depois da Home (que o componente acrescenta), são "Sobre nós"', () => {
    expect(metadadosDoInstitucional(umInstitucional(), ORIGEM).migalhas).toEqual([
      { rotulo: 'Sobre nós', href: null },
    ])
  })

  test('gera BreadcrumbList com as duas migalhas e nenhum outro JSON-LD', () => {
    expect(metadadosDoInstitucional(umInstitucional(), ORIGEM).metadados.jsonLd).toEqual([
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.tireshop.com.br/' },
          { '@type': 'ListItem', position: 2, name: 'Sobre nós' },
        ],
      },
    ])
  })
})
