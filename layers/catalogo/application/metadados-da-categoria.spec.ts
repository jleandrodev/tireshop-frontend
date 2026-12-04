import { Slug } from '#layers/shared'
import { describe, expect, test } from 'vitest'
import type { Categoria } from '../domain/categoria'
import { CriterioDeListagem } from '../domain/criterio-de-listagem'
import { metadadosDaCategoria } from './metadados-da-categoria'

// T-0318 · REQ-03-15 (ADR 0011, docs/domain/catalogo.md): função pura — a página aplica o
// resultado com `useSeoMeta`/`useHead` (T-0106); aqui só a regra, sem nada do Nuxt.

const ORIGEM = 'https://www.tireshop.com.br'

function umSlug(valor: string): Slug {
  const resultado = Slug.de(valor)
  if (!resultado.ok) throw new Error('slug de prova inválido')
  return resultado.valor
}

function umaCategoria(sobrescritas: Partial<Categoria> = {}): Categoria {
  return {
    slug: umSlug('carros-aro-17'),
    tipo: 'aro',
    titulo: 'Pneus aro 17 para carros',
    migalhas: [
      { rotulo: 'Pneus para carros', href: '/c/pneus-para-carros' },
      { rotulo: 'Aro 17', href: null },
    ],
    seo: {
      titulo: 'Pneus aro 17 para carros | TireShop',
      descricao: 'Pneus para carros aro 17 com 5% de desconto à vista.',
    },
    faq: [],
    ...sobrescritas,
  }
}

describe('metadadosDaCategoria', () => {
  test('T-1506: categoria sem produto nenhum fica noindex, follow', () => {
    const metadados = metadadosDaCategoria(
      umaCategoria({ tipo: 'marca' }),
      CriterioDeListagem.inicial('pirelli'),
      ORIGEM,
      { semProdutos: true },
    )

    expect(metadados.robots).toBe('noindex, follow')
  })

  test('título e descrição vêm de seo da categoria', () => {
    const categoria = umaCategoria()
    const criterio = CriterioDeListagem.inicial('carros-aro-17')

    const metadados = metadadosDaCategoria(categoria, criterio, ORIGEM)

    expect(metadados.titulo).toBe(categoria.seo.titulo)
    expect(metadados.descricao).toBe(categoria.seo.descricao)
  })

  test('página 2 acrescenta "página 2" ao título e mantém a canônica sem ordem', () => {
    const categoria = umaCategoria()
    const criterio = CriterioDeListagem.inicial('carros-aro-17')
      .comOrdem('menor_preco')
      .irParaPagina(2)

    const metadados = metadadosDaCategoria(categoria, criterio, ORIGEM)

    expect(metadados.titulo).toContain(categoria.seo.titulo)
    expect(metadados.titulo).toContain('página 2')
    expect(metadados.canonica).toContain('pagina=2')
    expect(metadados.canonica).not.toContain('ordem=')
  })

  test('sem filtro marcado, robots é "index, follow"', () => {
    const categoria = umaCategoria()
    const criterio = CriterioDeListagem.inicial('carros-aro-17')

    const metadados = metadadosDaCategoria(categoria, criterio, ORIGEM)

    expect(metadados.robots).toBe('index, follow')
  })

  test('com faceta marcada, robots é "noindex, follow"', () => {
    const categoria = umaCategoria()
    const criterio = CriterioDeListagem.inicial('carros-aro-17').alternar('marca', 'hankook')

    const metadados = metadadosDaCategoria(categoria, criterio, ORIGEM)

    expect(metadados.robots).toBe('noindex, follow')
  })

  test('gera BreadcrumbList com Home, departamento e a categoria', () => {
    const categoria = umaCategoria()
    const criterio = CriterioDeListagem.inicial('carros-aro-17')

    const metadados = metadadosDaCategoria(categoria, criterio, ORIGEM)

    const migalhas = metadados.jsonLd.find(
      (bloco): bloco is { '@type': 'BreadcrumbList'; itemListElement: readonly unknown[] } =>
        (bloco as { '@type'?: string })['@type'] === 'BreadcrumbList',
    )
    expect(migalhas).toBeDefined()
    expect(migalhas!.itemListElement).toHaveLength(3)
    expect((migalhas!.itemListElement[0] as { name: string }).name).toBe('Home')
    expect((migalhas!.itemListElement[1] as { name: string }).name).toBe('Pneus para carros')
    expect((migalhas!.itemListElement[2] as { name: string }).name).toBe('Aro 17')
  })

  test('gera FAQPage só quando há FAQ', () => {
    const criterio = CriterioDeListagem.inicial('carros-aro-17')

    const semFaq = metadadosDaCategoria(umaCategoria({ faq: [] }), criterio, ORIGEM)
    expect(
      semFaq.jsonLd.some((bloco) => (bloco as { '@type'?: string })['@type'] === 'FAQPage'),
    ).toBe(false)

    const comFaq = metadadosDaCategoria(
      umaCategoria({ faq: [{ pergunta: 'P?', respostaHtml: '<p>R</p>' }] }),
      criterio,
      ORIGEM,
    )
    expect(
      comFaq.jsonLd.some((bloco) => (bloco as { '@type'?: string })['@type'] === 'FAQPage'),
    ).toBe(true)
  })

  test('T-1304: parâmetro de teste (_falha, _atraso) e de campanha (utm_*) não entram na canônica', () => {
    const criterio = CriterioDeListagem.inicial('carros-aro-17')
      .alternar('_atraso', '1')
      .alternar('utm_source', 'x')
      .alternar('marca', 'hankook')

    const metadados = metadadosDaCategoria(umaCategoria(), criterio, ORIGEM)

    expect(metadados.canonica).not.toContain('_atraso')
    expect(metadados.canonica).not.toContain('utm_')
    expect(metadados.canonica).toContain('marca=hankook')
  })
})
