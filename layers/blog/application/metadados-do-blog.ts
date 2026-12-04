import { breadcrumbList, rotas, type Metadados, type Migalha } from '#layers/shared'
import type {
  Artigo,
  ArtigoResumo,
  CategoriaDoBlog,
  PaginaDeArtigos,
  PaginaDoBlog,
  Seo,
} from '../domain/artigo'
import type { Autor, AutorResumo } from '../domain/autor'
import type { AvaliacoesDoArtigo } from '../domain/avaliacao-do-artigo'

// T-1608 · REQ-16-06 (ADR 0011): metadados e JSON-LD das páginas do blog, como funções puras. A
// marcação só descreve o que está na página. Nota e comentário ilustrativos não são marcados, e o
// artigo nunca é marcado como `Product` para ganhar estrelas (retorno LS11).
export type MetadadosDoBlog = {
  readonly metadados: Metadados
  /** Sem a Home: o componente `Migalhas` a acrescenta. */
  readonly migalhas: readonly Migalha[]
}

const EDITORA = 'TireShop'
const CONTEXTO = 'https://schema.org'

const absoluta = (caminho: string, origem: string) => new URL(caminho, origem).toString()

function tituloDaPagina(titulo: string, pagina: number): string {
  return pagina > 1 ? `${titulo} — página ${pagina}` : titulo
}

function trilha(migalhas: readonly Migalha[], origem: string) {
  return breadcrumbList([{ rotulo: 'Home', href: rotas.home() }, ...migalhas], origem)
}

function listaDeArtigos(artigos: readonly ArtigoResumo[], origem: string) {
  return {
    '@type': 'ItemList',
    itemListElement: artigos.map((artigo, indice) => ({
      '@type': 'ListItem',
      position: indice + 1,
      name: artigo.titulo,
      url: absoluta(rotas.blogArtigo(artigo.slug), origem),
    })),
  }
}

function colecao(
  nome: string,
  seo: Seo,
  caminho: string,
  pagina: number,
  artigos: readonly ArtigoResumo[],
  migalhas: readonly Migalha[],
  origem: string,
): MetadadosDoBlog {
  const canonica = `${origem}${caminho}`
  return {
    migalhas,
    metadados: {
      titulo: tituloDaPagina(seo.titulo, pagina),
      descricao: seo.descricao,
      canonica,
      robots: 'index, follow',
      jsonLd: [
        {
          '@context': CONTEXTO,
          '@type': 'CollectionPage',
          name: nome,
          url: canonica,
          mainEntity: listaDeArtigos(artigos, origem),
        },
        trilha(migalhas, origem),
      ],
    },
  }
}

export function metadadosDaHomeDoBlog(
  blog: PaginaDoBlog,
  artigos: PaginaDeArtigos | null,
  pagina: number,
  origem: string,
): MetadadosDoBlog {
  return colecao(
    blog.titulo,
    blog.seo,
    rotas.blog({ pagina }),
    pagina,
    artigos?.itens ?? [],
    [{ rotulo: 'Blog', href: null }],
    origem,
  )
}

export function metadadosDaCategoriaDoBlog(
  categoria: CategoriaDoBlog,
  artigos: PaginaDeArtigos | null,
  pagina: number,
  origem: string,
): MetadadosDoBlog {
  return colecao(
    categoria.nome,
    categoria.seo,
    rotas.blogCategoria(categoria.slug, { pagina }),
    pagina,
    artigos?.itens ?? [],
    [
      { rotulo: 'Blog', href: rotas.blog() },
      { rotulo: categoria.nome, href: null },
    ],
    origem,
  )
}

export function metadadosDosAutores(origem: string): MetadadosDoBlog {
  const migalhas: readonly Migalha[] = [
    { rotulo: 'Blog', href: rotas.blog() },
    { rotulo: 'Autores', href: null },
  ]
  const canonica = `${origem}${rotas.blogAutores()}`
  const titulo = 'Autores do blog | TireShop'
  return {
    migalhas,
    metadados: {
      titulo,
      descricao: 'Quem escreve no blog da TireShop sobre pneus, manutenção e automobilismo.',
      canonica,
      robots: 'index, follow',
      jsonLd: [
        { '@context': CONTEXTO, '@type': 'CollectionPage', name: titulo, url: canonica },
        trilha(migalhas, origem),
      ],
    },
  }
}

function pessoaOuOrganizacao(autor: AutorResumo, origem: string) {
  return {
    '@type': autor.tipo === 'pessoa' ? 'Person' : 'Organization',
    name: autor.nome,
    url: absoluta(rotas.blogAutor(autor.slug), origem),
  }
}

export function metadadosDoAutor(autor: Autor, pagina: number, origem: string): MetadadosDoBlog {
  const migalhas: readonly Migalha[] = [
    { rotulo: 'Blog', href: rotas.blog() },
    { rotulo: 'Autores', href: rotas.blogAutores() },
    { rotulo: autor.nome, href: null },
  ]
  const canonica = `${origem}${rotas.blogAutor(autor.slug, { pagina })}`
  const descricao = autor.bio ?? `Artigos de ${autor.nome} no blog da TireShop.`
  return {
    migalhas,
    metadados: {
      titulo: tituloDaPagina(`${autor.nome} | Blog TireShop`, pagina),
      descricao,
      canonica,
      robots: 'index, follow',
      jsonLd: [
        {
          '@context': CONTEXTO,
          '@type': 'ProfilePage',
          url: canonica,
          mainEntity: {
            ...pessoaOuOrganizacao(autor, origem),
            ...(autor.bio ? { description: autor.bio } : {}),
            ...(autor.foto ? { image: absoluta(autor.foto.src, origem) } : {}),
          },
        },
        trilha(migalhas, origem),
      ],
    },
  }
}

/** Só o que o servidor pôs no HTML: a primeira fatia das avaliações. */
function avaliacoesMarcadas(avaliacoes: AvaliacoesDoArtigo | null) {
  if (!avaliacoes || avaliacoes.ilustrativo) return {}
  const { media, total, totalComentarios } = avaliacoes.resumo
  const comentarios = avaliacoes.itens.flatMap((item) =>
    item.comentario === null
      ? []
      : [
          {
            '@type': 'Comment',
            author: { '@type': 'Person', name: item.nome },
            datePublished: item.publicadoEm,
            text: item.comentario,
          },
        ],
  )
  return {
    ...(total > 0 && media !== null
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: media,
            ratingCount: total,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
    ...(comentarios.length > 0 ? { commentCount: totalComentarios, comment: comentarios } : {}),
  }
}

export function metadadosDoArtigo(
  artigo: Artigo,
  avaliacoes: AvaliacoesDoArtigo | null,
  origem: string,
): MetadadosDoBlog {
  const migalhas: readonly Migalha[] = [
    { rotulo: 'Blog', href: rotas.blog() },
    { rotulo: artigo.categoria.nome, href: rotas.blogCategoria(artigo.categoria.slug) },
    { rotulo: artigo.titulo, href: null },
  ]
  const canonica = `${origem}${rotas.blogArtigo(artigo.slug)}`
  return {
    migalhas,
    metadados: {
      titulo: artigo.seo.titulo,
      descricao: artigo.seo.descricao,
      canonica,
      robots: 'index, follow',
      jsonLd: [
        {
          '@context': CONTEXTO,
          '@type': 'BlogPosting',
          headline: artigo.titulo,
          description: artigo.seo.descricao,
          image: [absoluta(artigo.imagem.src, origem)],
          datePublished: artigo.publicadoEm,
          dateModified: artigo.atualizadoEm,
          author: pessoaOuOrganizacao(artigo.autor, origem),
          publisher: { '@type': 'Organization', name: EDITORA, url: absoluta('/', origem) },
          mainEntityOfPage: canonica,
          articleSection: artigo.categoria.nome,
          inLanguage: 'pt-BR',
          ...avaliacoesMarcadas(avaliacoes),
        },
        trilha(migalhas, origem),
      ],
    },
  }
}
