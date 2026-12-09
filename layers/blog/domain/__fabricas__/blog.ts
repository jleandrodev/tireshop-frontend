import { HtmlSeguro, Imagem, type Result } from '#layers/shared'
import type {
  Artigo,
  ArtigoResumo,
  CategoriaDoBlog,
  PaginaDeArtigos,
  PaginaDoBlog,
} from '../artigo'
import type { Autor } from '../autor'
import type { AvaliacaoDoArtigo, AvaliacoesDoArtigo } from '../avaliacao-do-artigo'

// T-1604 (docs/testing.md, "Fábricas"): um blog pequeno, no modelo do domínio.
function valor<T, E>(resultado: Result<T, E>): T {
  if (!resultado.ok) throw new Error(`fábrica do blog: ${JSON.stringify(resultado.erro)}`)
  return resultado.valor
}

const html = (texto: string) => valor(HtmlSeguro.criar(texto))

export const umaCapa = (alt = 'Pneu em detalhe') =>
  valor(Imagem.de({ src: '/img/blog/capa.webp', largura: 1200, altura: 675, alt }))

export function umAutor(sobrescritas: Partial<Autor> = {}): Autor {
  return {
    slug: 'tireshop',
    nome: 'TireShop',
    tipo: 'organizacao',
    foto: null,
    credencial: 'Equipe técnica',
    bio: 'Quem vende e monta pneus todo dia.',
    totalDeArtigos: 8,
    ...sobrescritas,
  }
}

export function umArtigoResumo(sobrescritas: Partial<ArtigoResumo> = {}): ArtigoResumo {
  return {
    slug: 'quando-trocar-o-pneu',
    titulo: 'Quando trocar o pneu',
    resumo: 'Os sinais que o pneu dá antes de ficar perigoso.',
    categoria: { slug: 'pneus', nome: 'Pneus' },
    autor: { slug: 'tireshop', nome: 'TireShop', tipo: 'organizacao', foto: null },
    publicadoEm: '2026-03-10',
    imagem: umaCapa(),
    ...sobrescritas,
  }
}

export function umArtigo(sobrescritas: Partial<Artigo> = {}): Artigo {
  return {
    ...umArtigoResumo(),
    autor: umAutor(),
    linhaDeApoio: 'Olhe o sulco, a idade e as bolhas.',
    resumoDoTexto: null,
    atualizadoEm: '2026-04-02',
    corpo: [
      { tipo: 'paragrafo', html: html('O pneu avisa antes de falhar.') },
      { tipo: 'titulo', nivel: 2, texto: 'Profundidade do sulco' },
      { tipo: 'paragrafo', html: html('O limite legal é <strong>1,6 mm</strong>.') },
      { tipo: 'titulo', nivel: 2, texto: 'Idade do pneu' },
      { tipo: 'paragrafo', html: html('Veja o código DOT.') },
    ],
    produtosRelacionados: [],
    relacionados: [umArtigoResumo({ slug: 'calibragem', titulo: 'Calibragem correta' })],
    seo: { titulo: 'Quando trocar o pneu | TireShop', descricao: 'Saiba quando trocar.' },
    ...sobrescritas,
  }
}

export function umaPaginaDeArtigos(
  itens: readonly ArtigoResumo[] = [umArtigoResumo()],
  sobrescritas: Partial<PaginaDeArtigos> = {},
): PaginaDeArtigos {
  return {
    itens,
    pagina: 1,
    porPagina: 9,
    total: itens.length,
    totalPaginas: itens.length === 0 ? 0 : 1,
    ...sobrescritas,
  }
}

export function umaCategoriaDoBlog(sobrescritas: Partial<CategoriaDoBlog> = {}): CategoriaDoBlog {
  return {
    slug: 'pneus',
    nome: 'Pneus',
    introducao: html('<p>Tudo sobre pneus.</p>'),
    seo: { titulo: 'Pneus | Blog TireShop', descricao: 'Artigos sobre pneus.' },
    ...sobrescritas,
  }
}

export function umaPaginaDoBlog(sobrescritas: Partial<PaginaDoBlog> = {}): PaginaDoBlog {
  return {
    titulo: 'Blog TireShop: tudo sobre pneus, manutenção e automobilismo',
    introducao: html('<p>Conteúdo para escolher e cuidar do pneu.</p>'),
    destaque: umArtigoResumo(),
    maisLidos: [umArtigoResumo({ slug: 'calibragem', titulo: 'Calibragem correta' })],
    categorias: [
      { slug: 'pneus', nome: 'Pneus' },
      { slug: 'dicas', nome: 'Dicas' },
    ],
    autores: [{ slug: 'tireshop', nome: 'TireShop', tipo: 'organizacao', foto: null }],
    seo: { titulo: 'Blog TireShop', descricao: 'O blog da TireShop.' },
    ...sobrescritas,
  }
}

export function umaAvaliacaoDoArtigo(
  sobrescritas: Partial<AvaliacaoDoArtigo> = {},
): AvaliacaoDoArtigo {
  return {
    id: 'a1',
    nome: 'Marina',
    nota: 5,
    comentario: 'Ajudou muito.',
    publicadoEm: '2026-04-10',
    ...sobrescritas,
  }
}

export function umasAvaliacoes(sobrescritas: Partial<AvaliacoesDoArtigo> = {}): AvaliacoesDoArtigo {
  const itens = sobrescritas.itens ?? [umaAvaliacaoDoArtigo()]
  return {
    resumo: { media: 4.5, total: 2, totalComentarios: 1 },
    itens,
    pagina: 1,
    porPagina: 5,
    total: itens.length,
    totalPaginas: 1,
    ilustrativo: false,
    ...sobrescritas,
  }
}
