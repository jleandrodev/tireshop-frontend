import type { ErroDeContrato, ErroDeRede, Result } from '#layers/shared'
import type { Navegacao } from './navegacao'
import type { PaginaInicial } from './pagina-inicial'

// T-0201 · REQ-02-01: a porta de saída do contexto, implementada pelo adaptador HTTP (T-0202).
// `ErroDeConteudo` cresce (ex.: `PaginaNaoEncontrada`) quando a task que precisar disso chegar
// (docs/domain/conteudo.md; `obterNavegacao` não tem "não encontrado" — é um recurso só).
export type ErroDeConteudo = ErroDeRede | ErroDeContrato

export type NavegacaoRepository = {
  obter: () => Promise<Result<Navegacao, ErroDeConteudo>>
}

// T-0901 · REQ-09-01: a porta dos conteúdos editoriais. Cresce com as políticas e o institucional
// (módulos 10 e 11), como diz docs/domain/conteudo.md.
export type ConteudoRepository = {
  paginaInicial: () => Promise<Result<PaginaInicial, ErroDeConteudo>>
}
