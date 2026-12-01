import { describe, expect, test } from 'vitest'
import { Contato } from '../domain/contato'
import { umaLoja } from '../domain/__fabricas__/loja'
import { metadadosDaLoja, type AutomotiveBusinessJsonLd } from './metadados-da-loja'

// T-1206 · REQ-12-22 (ADR 0011): título, descrição, canônica e o JSON-LD `AutomotiveBusiness` da
// loja de Curitiba (`loja-curitiba.json`), mais `FAQPage` quando há perguntas.

const ORIGEM = 'https://www.tireshop.com.br'

function blocos(loja = umaLoja()) {
  return metadadosDaLoja(loja, ORIGEM).jsonLd as [
    AutomotiveBusinessJsonLd,
    { '@type': string; mainEntity: unknown[] }?,
  ]
}

describe('metadadosDaLoja', () => {
  test('o título é o de seo e a descrição vem de seo', () => {
    const metadados = metadadosDaLoja(umaLoja(), ORIGEM)

    expect(metadados.titulo).toBe('TireShop Auto Center: a sua loja de pneus em Curitiba')
    expect(metadados.descricao).toMatch(/^Conheça nossa loja de pneus em Curitiba/)
    expect(metadados.robots).toBe('index, follow')
  })

  test("a canônica é a URL absoluta de rotas.loja('curitiba')", () => {
    expect(metadadosDaLoja(umaLoja(), ORIGEM).canonica).toBe(`${ORIGEM}/lojas/curitiba`)
  })

  test('gera AutomotiveBusiness com nome, telefone em E.164 e o endereço postal', () => {
    const [negocio] = blocos()

    expect(negocio).toMatchObject({
      '@context': 'https://schema.org',
      '@type': 'AutomotiveBusiness',
      name: 'TireShop Autocenter Curitiba',
      telephone: '+554133331777',
      url: `${ORIGEM}/lojas/curitiba`,
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Rua Westphalen, 2880',
        addressLocality: 'Curitiba',
        addressRegion: 'PR',
        addressCountry: 'BR',
      },
    })
  })

  test('image é a URL absoluta da fachada; hasMap é o link do mapa; sameAs traz Instagram e Facebook', () => {
    const [negocio] = blocos()

    expect(negocio.image).toBe(`${ORIGEM}/img/lojas/curitiba/fachada.webp`)
    expect(negocio.hasMap).toBe('https://goo.gl/maps/JVwDw5Xw4fx')
    expect(negocio.sameAs).toEqual([
      'https://www.instagram.com/tireshopcwb/',
      'https://www.facebook.com/TireShopBR/',
    ])
  })

  test('rede social nula não entra em sameAs', () => {
    const contato = Contato.criar({
      telefone: '(41) 3333-1777',
      whatsapp: ['5541984816579'],
      facebook: 'https://www.facebook.com/TireShopBR/',
    })
    if (!contato.ok) throw new Error('contato de prova inválido')

    const [negocio] = blocos(umaLoja({ contato: contato.valor }))

    expect(negocio.sameAs).toEqual(['https://www.facebook.com/TireShopBR/'])
  })

  test('com 4 perguntas, gera também FAQPage com 4 itens; sem perguntas, só o AutomotiveBusiness', () => {
    const [, faq] = blocos()
    expect(faq?.['@type']).toBe('FAQPage')
    expect(faq?.mainEntity).toHaveLength(4)

    const semPerguntas = metadadosDaLoja(umaLoja({ faq: [] }), ORIGEM).jsonLd
    expect(semPerguntas).toHaveLength(1)
  })

  test('não gera BreadcrumbList (a página de loja não tem migalhas)', () => {
    const tipos = metadadosDaLoja(umaLoja(), ORIGEM).jsonLd.map(
      (bloco) => (bloco as { '@type': string })['@type'],
    )

    expect(tipos).toEqual(['AutomotiveBusiness', 'FAQPage'])
  })
})
