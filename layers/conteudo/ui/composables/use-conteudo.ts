import { inject, type InjectionKey } from 'vue'
import type { Result } from '#layers/shared'
import { obterPaginaInicial } from '../../application/obter-pagina-inicial'
import type { PaginaInicial } from '../../domain/pagina-inicial'
import type { ConteudoRepository, ErroDeConteudo } from '../../domain/portas'

// T-0906 · REQ-09-16 (ADR 0002): o `ConteudoRepository` nasce num lugar só
// (app/plugins/12.conteudo.ts, o mesmo plugin da navegação) e chega aqui por injeção — nunca por
// `criarHttpConteudoRepository` direto numa tela. Políticas e institucional (módulos 10 e 11)
// entram aqui quando chegarem.
export const SIMBOLO_CONTEUDO_REPOSITORY: InjectionKey<ConteudoRepository> =
  Symbol('conteudoRepository')

export type CasosDeUsoDeConteudo = {
  obterPaginaInicial: () => Promise<Result<PaginaInicial, ErroDeConteudo>>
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
  }
}
