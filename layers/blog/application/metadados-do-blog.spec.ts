import { describe, expect, test } from 'vitest'
import { cabecaDaPagina } from '#layers/shared'
import {
  umArtigo,
  umaAvaliacaoDoArtigo,
  umaCategoriaDoBlog,
  umaPaginaDeArtigos,
  umaPaginaDoBlog,
  umasAvaliacoes,
  umAutor,
  umaCapa,
} from '../domain/__fabricas__/blog'
import {
  metadadosDaCategoriaDoBlog,
  metadadosDaHomeDoBlog,
  metadadosDoArtigo,
  metadadosDoAutor,
  metadadosDosAutores,
} from './metadados-do-blog'

// T-1608 · REQ-16-06
const origem = 'https://www.tireshop.com.br'

type Bloco = Record<string, unknown>

function bloco(jsonLd: readonly unknown[], tipo: string): Bloco {
  return (jsonLd as Bloco[]).find((item) => item['@type'] === tipo)!
}

describe('metadados do blog', () => {
  test('a home tem CollectionPage com os artigos, migalhas e a canônica da página', () => {
    const { metadados, migalhas } = metadadosDaHomeDoBlog(
      umaPaginaDoBlog(),
      umaPaginaDeArtigos(),
      2,
      origem,
    )

    expect(metadados.canonica).toBe(`${origem}/blog?pagina=2`)
    expect(metadados.titulo).toBe('Blog TireShop — página 2')
    expect(migalhas).toEqual([{ rotulo: 'Blog', href: null }])
    expect(bloco(metadados.jsonLd, 'CollectionPage').mainEntity).toMatchObject({
      itemListElement: [{ position: 1, url: `${origem}/blog/quando-trocar-o-pneu` }],
    })
    expect(bloco(metadados.jsonLd, 'BreadcrumbList')).toBeDefined()
  })

  test('categoria sem artigos carregados continua válida', () => {
    const { metadados } = metadadosDaCategoriaDoBlog(umaCategoriaDoBlog(), null, 1, origem)

    expect(metadados.canonica).toBe(`${origem}/blog/categoria/pneus`)
    expect(metadados.titulo).toBe('Pneus | Blog TireShop')
  })

  test('o artigo é BlogPosting com autor, datas e migalhas até a categoria', () => {
    const { metadados, migalhas } = metadadosDoArtigo(umArtigo(), null, origem)
    const post = bloco(metadados.jsonLd, 'BlogPosting')

    expect(post).toMatchObject({
      headline: 'Quando trocar o pneu',
      datePublished: '2026-03-10',
      dateModified: '2026-04-02',
      author: { '@type': 'Organization', url: `${origem}/blog/autor/tireshop` },
      image: [`${origem}/img/blog/capa.webp`],
      mainEntityOfPage: `${origem}/blog/quando-trocar-o-pneu`,
    })
    expect(post).not.toHaveProperty('aggregateRating')
    expect(post).not.toHaveProperty('comment')
    expect(migalhas.map((migalha) => migalha.href)).toEqual([
      '/blog',
      '/blog/categoria/pneus',
      null,
    ])
  })

  test('com avaliações reais, marca a média e só os comentários visíveis', () => {
    const avaliacoes = umasAvaliacoes({
      itens: [umaAvaliacaoDoArtigo(), umaAvaliacaoDoArtigo({ id: 'a2', comentario: null })],
    })

    const post = bloco(
      metadadosDoArtigo(umArtigo(), avaliacoes, origem).metadados.jsonLd,
      'BlogPosting',
    )

    expect(post.aggregateRating).toMatchObject({ ratingValue: 4.5, ratingCount: 2 })
    expect(post.comment).toHaveLength(1)
    expect(post.commentCount).toBe(1)
  })

  test.each([
    ['ilustrativas', umasAvaliacoes({ ilustrativo: true })],
    [
      'ausentes',
      umasAvaliacoes({ itens: [], resumo: { media: null, total: 0, totalComentarios: 0 } }),
    ],
  ])('avaliações %s não são marcadas', (_nome, avaliacoes) => {
    const post = bloco(
      metadadosDoArtigo(umArtigo(), avaliacoes, origem).metadados.jsonLd,
      'BlogPosting',
    )

    expect(post).not.toHaveProperty('aggregateRating')
    expect(post).not.toHaveProperty('comment')
  })

  test('um comentário com </script> não fecha o bloco', () => {
    const avaliacoes = umasAvaliacoes({
      itens: [umaAvaliacaoDoArtigo({ comentario: '</script><script>alert(1)</script>' })],
    })
    const { metadados } = metadadosDoArtigo(umArtigo(), avaliacoes, origem)

    const cabeca = cabecaDaPagina(metadados, { indexavel: true, tituloPadrao: 'TireShop' })

    expect(cabeca.jsonLd.join('')).not.toContain('</script')
  })

  test('autor pessoa vira Person num ProfilePage; a lista de autores é CollectionPage', () => {
    const autor = umAutor({ tipo: 'pessoa', nome: 'Ana', slug: 'ana', foto: umaCapa() })

    const perfil = bloco(metadadosDoAutor(autor, 1, origem).metadados.jsonLd, 'ProfilePage')

    expect(perfil.mainEntity).toMatchObject({
      '@type': 'Person',
      name: 'Ana',
      image: expect.any(String),
    })
    expect(metadadosDoAutor(umAutor({ bio: null }), 1, origem).metadados.descricao).toContain(
      'Artigos de TireShop',
    )
    expect(metadadosDosAutores(origem).metadados.canonica).toBe(`${origem}/blog/autores`)
  })
})
