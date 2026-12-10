// T-1612 · REQ-16-01, REQ-16-05 (ADR 0003): o blog do mock, montado a partir de
// `mocks/fixtures/_base/blog.json` (uma fonte só) e de `_base/produtos.json`. Funções puras, sem
// Nitro. As avaliações do mock são exemplos: saem marcadas como `ilustrativo`.
import { lerFixtureJson } from './mock'

type ImagemBase = { src: string; largura: number; altura: number; alt: string }
type SeoBase = { titulo: string; descricao: string }

type AutorBase = {
  slug: string
  nome: string
  tipo: 'pessoa' | 'organizacao'
  foto: ImagemBase | null
  credencial: string | null
  bio: string | null
}

type ArtigoBase = {
  slug: string
  titulo: string
  resumo: string
  categoria: string
  autor: string
  publicadoEm: string
  atualizadoEm: string
  imagem: ImagemBase
  linhaDeApoio: string | null
  resumoDoTexto?: string | null
  blocos: unknown[]
  produtos: string[]
  seo: SeoBase
}

type AvaliacaoBase = {
  id: string
  nome: string
  nota: number
  comentario: string | null
  publicadoEm: string
}

export type BlogBase = {
  pagina: {
    titulo: string
    introducaoHtml: string
    destaque: string | null
    maisLidos: string[]
    seo: SeoBase
  }
  categorias: Array<{ slug: string; nome: string; introducaoHtml: string; seo: SeoBase }>
  autores: AutorBase[]
  artigos: ArtigoBase[]
  avaliacoes: Record<string, AvaliacaoBase[]>
}

export type ProdutoDaBaseDoBlog = { readonly id: string; readonly [campo: string]: unknown }

export const ARTIGOS_POR_PAGINA_DO_MOCK = 9
export const AVALIACOES_POR_PAGINA = 5
const MAXIMO_DE_RELACIONADOS_DO_BLOG = 3

const CAMPOS_DO_RESUMO_DO_PRODUTO = [
  'id',
  'slug',
  'nome',
  'marca',
  'medida',
  'departamento',
  'imagem',
  'preco',
  'promocao',
  'freteGratis',
  'tem360',
  'avaliacao',
  'disponibilidade',
  'runFlat',
  'terreno',
  'desenho',
] as const

export function lerBlogBase(): Promise<BlogBase> {
  return lerFixtureJson('_base/blog') as Promise<BlogBase>
}

const maisNovoPrimeiro = (a: ArtigoBase, b: ArtigoBase) =>
  b.publicadoEm.localeCompare(a.publicadoEm)

function autorResumo(base: BlogBase, slug: string) {
  const autor = base.autores.find((item) => item.slug === slug)!
  return { slug: autor.slug, nome: autor.nome, tipo: autor.tipo, foto: autor.foto }
}

export function montarAutorDoBlog(base: BlogBase, slug: string) {
  const autor = base.autores.find((item) => item.slug === slug)
  if (!autor) return undefined
  const totalDeArtigos = base.artigos.filter((artigo) => artigo.autor === slug).length
  return { ...autor, totalDeArtigos }
}

export function montarAutoresDoBlog(base: BlogBase) {
  return { itens: base.autores.map((autor) => montarAutorDoBlog(base, autor.slug)!) }
}

// T-2003 · REQ-20-03: o mock manda `total` (proposta P4), a contagem de artigos da categoria.
export function montarCategoriasDoBlog(base: BlogBase) {
  return {
    itens: base.categorias.map(({ slug, nome }) => ({
      slug,
      nome,
      total: base.artigos.filter((artigo) => artigo.categoria === slug).length,
    })),
  }
}

/** T-2002 · REQ-20-02: sem acento e sem caixa, para "calibragem" achar "Calibragem". */
function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

function casaComABusca(artigo: ArtigoBase, busca: unknown): boolean {
  if (typeof busca !== 'string' || !busca.trim()) return true
  const termo = normalizar(busca.trim())
  return normalizar(`${artigo.titulo} ${artigo.resumo}`).includes(termo)
}

export function montarCategoriaDoBlog(base: BlogBase, slug: string) {
  return base.categorias.find((categoria) => categoria.slug === slug)
}

function resumoDoArtigo(base: BlogBase, artigo: ArtigoBase) {
  const categoria = base.categorias.find((item) => item.slug === artigo.categoria)!
  return {
    slug: artigo.slug,
    titulo: artigo.titulo,
    resumo: artigo.resumo,
    categoria: { slug: categoria.slug, nome: categoria.nome },
    autor: autorResumo(base, artigo.autor),
    publicadoEm: artigo.publicadoEm,
    imagem: artigo.imagem,
  }
}

function resumosPorSlug(base: BlogBase, slugs: readonly string[]) {
  return slugs.flatMap((slug) => {
    const artigo = base.artigos.find((item) => item.slug === slug)
    return artigo ? [resumoDoArtigo(base, artigo)] : []
  })
}

export function montarPaginaDoBlog(base: BlogBase) {
  const { titulo, introducaoHtml, destaque, maisLidos, seo } = base.pagina
  return {
    titulo,
    introducaoHtml,
    destaque: destaque ? (resumosPorSlug(base, [destaque])[0] ?? null) : null,
    maisLidos: resumosPorSlug(base, maisLidos),
    categorias: montarCategoriasDoBlog(base).itens,
    autores: base.autores.map((autor) => autorResumo(base, autor.slug)),
    seo,
  }
}

function paginar<T>(itens: readonly T[], pagina: number, porPagina: number) {
  const total = itens.length
  const inicio = (pagina - 1) * porPagina
  return {
    itens: itens.slice(inicio, inicio + porPagina),
    pagina,
    porPagina,
    total,
    totalPaginas: Math.ceil(total / porPagina),
  }
}

function inteiroPositivo(valor: unknown, padrao: number): number {
  const n = Number(valor)
  return Number.isInteger(n) && n > 0 ? n : padrao
}

export function montarArtigosDoBlog(base: BlogBase, query: Record<string, unknown>) {
  const itens = [...base.artigos]
    .filter((artigo) => !query.categoria || artigo.categoria === query.categoria)
    .filter((artigo) => !query.autor || artigo.autor === query.autor)
    .filter((artigo) => casaComABusca(artigo, query.busca))
    .sort(maisNovoPrimeiro)
    .map((artigo) => resumoDoArtigo(base, artigo))
  return paginar(
    itens,
    inteiroPositivo(query.pagina, 1),
    Math.min(inteiroPositivo(query.porPagina, ARTIGOS_POR_PAGINA_DO_MOCK), 48),
  )
}

export function montarArtigoDoBlog(
  base: BlogBase,
  produtos: readonly ProdutoDaBaseDoBlog[],
  slug: string,
) {
  const artigo = base.artigos.find((item) => item.slug === slug)
  if (!artigo) return undefined
  const outros = base.artigos.filter((item) => item.slug !== slug).sort(maisNovoPrimeiro)
  const mesmaCategoria = outros.filter((item) => item.categoria === artigo.categoria)
  const relacionados = [...new Set([...mesmaCategoria, ...outros])]
    .slice(0, MAXIMO_DE_RELACIONADOS_DO_BLOG)
    .map((item) => resumoDoArtigo(base, item))
  const citados = artigo.produtos.flatMap((id) => {
    const produto = produtos.find((item) => item.id === id)
    if (!produto) return []
    return [Object.fromEntries(CAMPOS_DO_RESUMO_DO_PRODUTO.map((campo) => [campo, produto[campo]]))]
  })
  return {
    ...resumoDoArtigo(base, artigo),
    autor: montarAutorDoBlog(base, artigo.autor)!,
    linhaDeApoio: artigo.linhaDeApoio,
    resumoDoTexto: artigo.resumoDoTexto ?? null,
    atualizadoEm: artigo.atualizadoEm,
    blocos: artigo.blocos,
    produtosRelacionados: citados,
    relacionados,
    seo: artigo.seo,
  }
}

export function montarAvaliacoesDoArtigo(base: BlogBase, slug: string, pagina: unknown) {
  if (!base.artigos.some((artigo) => artigo.slug === slug)) return undefined
  const todas = base.avaliacoes[slug] ?? []
  const soma = todas.reduce((total, item) => total + item.nota, 0)
  return {
    resumo: {
      media: todas.length === 0 ? null : Math.round((soma / todas.length) * 10) / 10,
      total: todas.length,
      totalComentarios: todas.filter((item) => item.comentario !== null).length,
    },
    ...paginar(todas, inteiroPositivo(pagina, 1), AVALIACOES_POR_PAGINA),
    ilustrativo: true,
  }
}

export function montarSitemapDoBlog(base: BlogBase) {
  const ultimaDe = (filtro: (artigo: ArtigoBase) => boolean) =>
    base.artigos
      .filter(filtro)
      .map((artigo) => artigo.atualizadoEm)
      .sort()
      .at(-1)
  return {
    itens: [
      ...base.artigos.map((artigo) => ({
        tipo: 'artigo',
        slug: artigo.slug,
        atualizadoEm: artigo.atualizadoEm,
      })),
      ...base.categorias.flatMap(({ slug }) => {
        const atualizadoEm = ultimaDe((artigo) => artigo.categoria === slug)
        return atualizadoEm ? [{ tipo: 'categoria', slug, atualizadoEm }] : []
      }),
      ...base.autores.flatMap(({ slug }) => {
        const atualizadoEm = ultimaDe((artigo) => artigo.autor === slug)
        return atualizadoEm ? [{ tipo: 'autor', slug, atualizadoEm }] : []
      }),
    ],
  }
}
