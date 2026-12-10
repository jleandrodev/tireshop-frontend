import type { ErroDeContrato, ErroDeRede, Result, Slug } from '#layers/shared'
import type { Institucional } from './institucional'
import type { ResumoDePolitica } from './menu-de-politicas'
import type { Navegacao } from './navegacao'
import type { PaginaEmBlocos } from './pagina-em-blocos'
import type { PaginaInicial } from './pagina-inicial'
import type { Politica } from './politica'

// T-0201 · REQ-02-01: a porta de saída do contexto, implementada pelo adaptador HTTP (T-0202).
// `ErroDeConteudo` cresce (ex.: `PaginaNaoEncontrada`) quando a task que precisar disso chegar
// (docs/domain/conteudo.md; `obterNavegacao` não tem "não encontrado" — é um recurso só).
export type ErroDeConteudo = ErroDeRede | ErroDeContrato

export type NavegacaoRepository = {
  obter: () => Promise<Result<Navegacao, ErroDeConteudo>>
}

// T-0901 · REQ-09-01: a porta dos conteúdos editoriais. Cresce com as políticas e o institucional
// (módulos 10 e 11), como diz docs/domain/conteudo.md.
// T-1003 · REQ-10-01, REQ-10-10, REQ-10-11: as políticas — a lista do menu e uma página por slug.
// `PaginaNaoEncontrada` é o 404 (a página responde 404); só `politica(slug)` o devolve.
export type ConteudoRepository = {
  paginaInicial: () => Promise<Result<PaginaInicial, ErroDeConteudo>>
  politicas: () => Promise<Result<ResumoDePolitica[], ErroDeConteudo>>
  politica: (slug: Slug) => Promise<Result<Politica, PaginaNaoEncontrada | ErroDeConteudo>>
  // T-1102 · REQ-11-12: o Sobre nós (um recurso só, sem "não encontrado").
  institucional: () => Promise<Result<Institucional, ErroDeConteudo>>
  // T-2103 · REQ-21-02, REQ-21-05: uma landing page em blocos pelo slug; 404 vira
  // `PaginaNaoEncontrada` (a página responde 404).
  pagina: (slug: Slug) => Promise<Result<PaginaEmBlocos, PaginaNaoEncontrada | ErroDeConteudo>>
}

export type PaginaNaoEncontrada = {
  readonly tipo: 'PaginaNaoEncontrada'
  readonly slug: string
}

export function paginaNaoEncontrada(slug: string): PaginaNaoEncontrada {
  return { tipo: 'PaginaNaoEncontrada', slug }
}
