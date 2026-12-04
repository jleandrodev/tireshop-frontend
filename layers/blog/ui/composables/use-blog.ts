import { inject, type InjectionKey } from 'vue'
import { avaliarArtigo, listarAvaliacoesDoArtigo } from '../../application/avaliar-artigo'
import {
  listarArtigos,
  obterArtigo,
  obterAutor,
  obterCategoriaDoBlog,
} from '../../application/ler-o-blog'
import type { DadosDoEnvio } from '../../domain/avaliacao-do-artigo'
import type {
  AvaliacoesDoArtigoGateway,
  BlogRepository,
  FiltroDeArtigos,
} from '../../domain/portas'

// T-1613 · REQ-16-01 (ADR 0002): as portas nascem em app/plugins/18.blog.ts e chegam por injeção.
export const SIMBOLO_BLOG_REPOSITORY: InjectionKey<BlogRepository> = Symbol('blogRepository')
export const SIMBOLO_AVALIACOES_DO_ARTIGO: InjectionKey<AvaliacoesDoArtigoGateway> =
  Symbol('avaliacoesDoArtigo')

function exigir<T>(porta: T | undefined, nome: string): T {
  if (!porta) throw new Error(`useBlog: nenhum ${nome} foi fornecido (ver app/plugins/18.blog.ts)`)
  return porta
}

export function useBlog() {
  const repositorio = exigir(inject(SIMBOLO_BLOG_REPOSITORY), 'BlogRepository')
  return {
    obterPaginaDoBlog: () => repositorio.pagina(),
    listarArtigos: (filtro: FiltroDeArtigos) => listarArtigos(repositorio, filtro),
    obterArtigo: (slug: string) => obterArtigo(repositorio, slug),
    listarCategorias: () => repositorio.categorias(),
    obterCategoria: (slug: string) => obterCategoriaDoBlog(repositorio, slug),
    listarAutores: () => repositorio.autores(),
    obterAutor: (slug: string) => obterAutor(repositorio, slug),
  }
}

export function useEnvioDeAvaliacao() {
  const gateway = exigir(inject(SIMBOLO_AVALIACOES_DO_ARTIGO), 'AvaliacoesDoArtigoGateway')
  return {
    listarAvaliacoes: (slug: string, pagina: number) =>
      listarAvaliacoesDoArtigo(gateway, slug, pagina),
    avaliar: (slug: string, dados: DadosDoEnvio) => avaliarArtigo(gateway, slug, dados),
  }
}
