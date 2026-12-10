import type {
  ErroDeContrato,
  ErroDeRede,
  ErroDeValidacao,
  NaoEncontrado,
  Result,
  Slug,
} from '#layers/shared'
import type {
  Artigo,
  CategoriaDoBlog,
  CategoriaResumida,
  ItemDoSitemapDoBlog,
  PaginaDeArtigos,
  PaginaDoBlog,
} from './artigo'
import type { Autor } from './autor'
import type { AvaliacoesDoArtigo, EnvioDeAvaliacao } from './avaliacao-do-artigo'

// T-1606 · REQ-16-01 (docs/domain/blog.md, ADR 0002): as portas de saída do contexto.
export type ErroDoBlog = ErroDeRede | ErroDeContrato

export type FiltroDeArtigos = {
  readonly categoria?: string
  readonly autor?: string
  /** T-2002 · REQ-20-02: termo da caixa "Buscar no blog" (proposta P3). */
  readonly busca?: string
  readonly pagina: number
}

export type BlogRepository = {
  pagina: () => Promise<Result<PaginaDoBlog, ErroDoBlog>>
  artigos: (filtro: FiltroDeArtigos) => Promise<Result<PaginaDeArtigos, ErroDoBlog>>
  artigo: (slug: Slug) => Promise<Result<Artigo, NaoEncontrado | ErroDoBlog>>
  categorias: () => Promise<Result<CategoriaResumida[], ErroDoBlog>>
  categoria: (slug: Slug) => Promise<Result<CategoriaDoBlog, NaoEncontrado | ErroDoBlog>>
  autores: () => Promise<Result<Autor[], ErroDoBlog>>
  autor: (slug: Slug) => Promise<Result<Autor, NaoEncontrado | ErroDoBlog>>
  sitemap: () => Promise<Result<ItemDoSitemapDoBlog[], ErroDoBlog>>
}

export type ConfirmacaoDaAvaliacao = { readonly mensagem: string }

export type ErroDoEnvio = ErroDeValidacao | NaoEncontrado | ErroDoBlog

export type AvaliacoesDoArtigoGateway = {
  listar: (
    slug: Slug,
    pagina: number,
  ) => Promise<Result<AvaliacoesDoArtigo, NaoEncontrado | ErroDoBlog>>
  enviar: (
    slug: Slug,
    envio: EnvioDeAvaliacao,
  ) => Promise<Result<ConfirmacaoDaAvaliacao, ErroDoEnvio>>
}
