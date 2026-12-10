import { inject, type InjectionKey } from 'vue'
import type { Result } from '#layers/shared'
import { listarPoliticas } from '../../application/listar-politicas'
import { obterInstitucional } from '../../application/obter-institucional'
import { obterPaginaEmBlocos } from '../../application/obter-pagina-em-blocos'
import { obterPaginaInicial } from '../../application/obter-pagina-inicial'
import { obterPolitica } from '../../application/obter-politica'
import type { Institucional } from '../../domain/institucional'
import type { ResumoDePolitica } from '../../domain/menu-de-politicas'
import type { PaginaEmBlocos } from '../../domain/pagina-em-blocos'
import type { PaginaInicial } from '../../domain/pagina-inicial'
import type { Politica } from '../../domain/politica'
import type { ConteudoRepository, ErroDeConteudo, PaginaNaoEncontrada } from '../../domain/portas'

// T-0906 · REQ-09-16 (ADR 0002): o `ConteudoRepository` nasce num lugar só
// (app/plugins/12.conteudo.ts, o mesmo plugin da navegação) e chega aqui por injeção — nunca por
// `criarHttpConteudoRepository` direto numa tela.
// T-1008 · REQ-10-11: as políticas entram aqui, sem mudar o que a Home já usa; o institucional
// (módulo 11) entra do mesmo jeito.
export const SIMBOLO_CONTEUDO_REPOSITORY: InjectionKey<ConteudoRepository> =
  Symbol('conteudoRepository')

export type CasosDeUsoDeConteudo = {
  obterPaginaInicial: () => Promise<Result<PaginaInicial, ErroDeConteudo>>
  listarPoliticas: () => Promise<Result<ResumoDePolitica[], ErroDeConteudo>>
  obterPolitica: (slug: string) => Promise<Result<Politica, PaginaNaoEncontrada | ErroDeConteudo>>
  obterInstitucional: () => Promise<Result<Institucional, ErroDeConteudo>>
  // T-2103: a landing page em blocos (`/lp/{slug}`).
  obterPaginaEmBlocos: (
    slug: string,
  ) => Promise<Result<PaginaEmBlocos, PaginaNaoEncontrada | ErroDeConteudo>>
}

export function useConteudo(): CasosDeUsoDeConteudo {
  const repositorio = inject(SIMBOLO_CONTEUDO_REPOSITORY)
  if (!repositorio) {
    throw new Error(
      'useConteudo: nenhum ConteudoRepository foi fornecido (ver app/plugins/12.conteudo.ts)',
    )
  }
  return {
    obterPaginaInicial: () => obterPaginaInicial(repositorio),
    listarPoliticas: () => listarPoliticas(repositorio),
    obterPolitica: (slug) => obterPolitica(repositorio, slug),
    obterInstitucional: () => obterInstitucional(repositorio),
    obterPaginaEmBlocos: (slug) => obterPaginaEmBlocos(repositorio, slug),
  }
}
