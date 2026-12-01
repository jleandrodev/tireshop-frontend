import { describe, expect, test } from 'vitest'
import { umaPaginaInicial } from '../domain/__fabricas__/pagina-inicial'
import { metadadosDaHome } from './metadados-da-home'

// T-0914 · REQ-09-17 (ADR 0011): os metadados da Home (`home.json`).

const ORIGEM = 'https://www.tireshop.com.br'

type Bloco = {
  '@type': string
  mainEntity?: { name: string; acceptedAnswer: { text: string } }[]
}

describe('metadadosDaHome', () => {
  test('o título é "TireShop: pneus novos com nota fiscal e garantia, em até 12x sem juros" e a descrição vem de seo', () => {
    const metadados = metadadosDaHome(umaPaginaInicial(), ORIGEM)

    expect(metadados.titulo).toBe(
      'TireShop: pneus novos com nota fiscal e garantia, em até 12x sem juros',
    )
    expect(metadados.descricao).toBe(umaPaginaInicial().seo.descricao)
    expect(metadados.robots).toBe('index, follow')
  })

  test('a canônica é a raiz do site, sem parâmetros', () => {
    expect(metadadosDaHome(umaPaginaInicial(), ORIGEM).canonica).toBe(`${ORIGEM}/`)
  })

  test('gera FAQPage com as 6 perguntas, com a resposta em texto (sem tags)', () => {
    const [faq] = metadadosDaHome(umaPaginaInicial(), ORIGEM).jsonLd as Bloco[]

    expect(faq?.['@type']).toBe('FAQPage')
    expect(faq?.mainEntity).toHaveLength(6)
    expect(faq?.mainEntity?.[0]?.name).toBe(
      'Quais são os diferenciais da TireShop no mercado de pneus online?',
    )
    for (const pergunta of faq?.mainEntity ?? []) {
      expect(pergunta.acceptedAnswer.text).not.toMatch(/<[^>]+>/)
    }
    expect(faq?.mainEntity?.[0]?.acceptedAnswer.text).toContain('estoque 100% próprio')
  })

  test('sem perguntas, não gera FAQPage', () => {
    expect(metadadosDaHome(umaPaginaInicial({ faq: [] }), ORIGEM).jsonLd).toEqual([])
  })

  test('não gera BreadcrumbList (a Home não tem migalhas)', () => {
    const tipos = (metadadosDaHome(umaPaginaInicial(), ORIGEM).jsonLd as Bloco[]).map(
      (bloco) => bloco['@type'],
    )

    expect(tipos).not.toContain('BreadcrumbList')
    expect(tipos).toEqual(['FAQPage'])
  })
})
