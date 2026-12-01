import { describe, expect, test } from 'vitest'
import { umaPolitica, umaPoliticaDePerguntasFrequentes } from '../domain/__fabricas__/politica'
import { metadadosDaPolitica } from './metadados-da-politica'

// T-1004 · REQ-10-12: metadados e dados estruturados da política.

const ORIGEM = 'https://www.tireshop.com.br'

function tiposDeJsonLd(jsonLd: readonly unknown[]): string[] {
  return jsonLd.map((bloco) => (bloco as { '@type': string })['@type'])
}

describe('metadadosDaPolitica', () => {
  test('título e descrição vêm de seo', () => {
    const { metadados } = metadadosDaPolitica(umaPolitica(), ORIGEM)

    expect(metadados.titulo).toBe('Trocas e Devoluções | Ajuda | TireShop')
    expect(metadados.descricao).toBe('Política de Trocas e Devoluções da TireShop | Saiba mais')
    expect(metadados.robots).toBe('index, follow')
  })

  test('a canônica é a URL absoluta de rotas.politica(slug)', () => {
    expect(metadadosDaPolitica(umaPolitica(), ORIGEM).metadados.canonica).toBe(
      'https://www.tireshop.com.br/ajuda/trocas-e-devolucoes',
    )
  })

  test('as migalhas, depois da Home (que o componente acrescenta), são "Ajuda" sem link e o rótulo do menu', () => {
    expect(metadadosDaPolitica(umaPolitica(), ORIGEM).migalhas).toEqual([
      { rotulo: 'Ajuda', href: null },
      { rotulo: 'Trocas e Devoluções', href: null },
    ])
  })

  test('gera BreadcrumbList com Home, Ajuda e a página', () => {
    const { metadados } = metadadosDaPolitica(umaPolitica(), ORIGEM)

    expect(metadados.jsonLd).toEqual([
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.tireshop.com.br/' },
          { '@type': 'ListItem', position: 2, name: 'Ajuda' },
          { '@type': 'ListItem', position: 3, name: 'Trocas e Devoluções' },
        ],
      },
    ])
  })

  test('Perguntas Frequentes gera FAQPage com 17 perguntas', () => {
    const { metadados } = metadadosDaPolitica(umaPoliticaDePerguntasFrequentes(), ORIGEM)

    expect(tiposDeJsonLd(metadados.jsonLd)).toEqual(['BreadcrumbList', 'FAQPage'])
    const faq = metadados.jsonLd[1] as {
      mainEntity: { name: string; acceptedAnswer: { text: string } }[]
    }
    expect(faq.mainEntity).toHaveLength(17)
    expect(faq.mainEntity[0]).toMatchObject({
      name: 'TireShop tem loja física?',
      acceptedAnswer: {
        text: 'Sim, a TireShop possui lojas físicas. Para encontrar a loja mais próxima de você, basta acessar nossa página de Lojas Físicas.',
      },
    })
  })

  test('política sem bloco faq não gera FAQPage', () => {
    expect(tiposDeJsonLd(metadadosDaPolitica(umaPolitica(), ORIGEM).metadados.jsonLd)).toEqual([
      'BreadcrumbList',
    ])
  })
})
