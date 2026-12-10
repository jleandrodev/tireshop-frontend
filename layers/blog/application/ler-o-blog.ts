import {
  erroDeValidacao,
  falha,
  naoEncontrado,
  Slug,
  type ErroDeValidacao,
  type NaoEncontrado,
  type Result,
} from '#layers/shared'
import {
  SLUGS_RESERVADOS,
  type Artigo,
  type CategoriaDoBlog,
  type PaginaDeArtigos,
} from '../domain/artigo'
import type { Autor } from '../domain/autor'
import type { BlogRepository, ErroDoBlog, FiltroDeArtigos } from '../domain/portas'

// T-1606 · REQ-16-01 a REQ-16-04: as leituras do blog. Slug fora do formato (ou reservado) nem
// chega à porta: é uma página que não existe.
function porSlug<T>(
  slug: string,
  titulo: string,
  buscar: (slug: Slug) => Promise<Result<T, NaoEncontrado | ErroDoBlog>>,
): Promise<Result<T, NaoEncontrado | ErroDoBlog>> {
  const valido = Slug.de(slug)
  if (!valido.ok) return Promise.resolve(falha(naoEncontrado(titulo)))
  return buscar(valido.valor)
}

export function obterArtigo(
  repositorio: BlogRepository,
  slug: string,
): Promise<Result<Artigo, NaoEncontrado | ErroDoBlog>> {
  const titulo = 'Artigo não encontrado'
  if (SLUGS_RESERVADOS.includes(slug)) return Promise.resolve(falha(naoEncontrado(titulo)))
  return porSlug(slug, titulo, repositorio.artigo)
}

export function obterCategoriaDoBlog(
  repositorio: BlogRepository,
  slug: string,
): Promise<Result<CategoriaDoBlog, NaoEncontrado | ErroDoBlog>> {
  return porSlug(slug, 'Categoria não encontrada', repositorio.categoria)
}

export function obterAutor(
  repositorio: BlogRepository,
  slug: string,
): Promise<Result<Autor, NaoEncontrado | ErroDoBlog>> {
  return porSlug(slug, 'Autor não encontrado', repositorio.autor)
}

export function listarArtigos(
  repositorio: BlogRepository,
  filtro: FiltroDeArtigos,
): Promise<Result<PaginaDeArtigos, ErroDeValidacao | ErroDoBlog>> {
  if (!Number.isInteger(filtro.pagina) || filtro.pagina < 1) {
    return Promise.resolve(
      falha(erroDeValidacao([{ campo: 'pagina', mensagem: `Página inválida: ${filtro.pagina}.` }])),
    )
  }
  const busca = termoDeBusca(filtro.busca)
  const { busca: _ignorada, ...semBusca } = filtro
  return repositorio.artigos(busca ? { ...semBusca, busca } : semBusca)
}

/** T-2002 · REQ-20-02: o termo vai aparado e com até 80 caracteres; em branco, não vai. */
export const MAXIMO_DA_BUSCA = 80

function termoDeBusca(valor: string | undefined): string | undefined {
  const termo = valor?.trim().replace(/\s+/g, ' ').slice(0, MAXIMO_DA_BUSCA).trim()
  return termo || undefined
}

/** `?busca=` da URL: texto aparado, ou nada. */
export function buscaDaConsulta(valor: unknown): string | undefined {
  const bruto = Array.isArray(valor) ? valor[0] : valor
  return typeof bruto === 'string' ? termoDeBusca(bruto) : undefined
}

/** `?pagina=` da URL: o que não for um inteiro positivo é a primeira página. */
export function paginaDaConsulta(valor: unknown): number {
  const pagina = Number(Array.isArray(valor) ? valor[0] : valor)
  return Number.isInteger(pagina) && pagina > 0 ? pagina : 1
}
