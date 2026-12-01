import { falha, ok, type Result } from '#layers/shared'
import { umaPaginaInicial } from '../../domain/__fabricas__/pagina-inicial'
import type { PaginaInicial } from '../../domain/pagina-inicial'
import type { ConteudoRepository, ErroDeConteudo } from '../../domain/portas'

// T-0901 (docs/testing.md, "Portas falsas"): em memória. Por padrão responde a Home de
// `home.json` (a fábrica); conta as chamadas, para quem precisa provar que buscou uma vez só.
export type ConteudoRepositoryFalso = ConteudoRepository & {
  programarSucesso: (pagina: PaginaInicial) => void
  programarFalha: (erro: ErroDeConteudo) => void
  readonly chamadas: { total: number }
}

export function criarConteudoRepositoryFalso(): ConteudoRepositoryFalso {
  let resposta: Result<PaginaInicial, ErroDeConteudo> = ok(umaPaginaInicial())
  const chamadas = { total: 0 }

  return {
    chamadas,
    programarSucesso: (pagina) => {
      resposta = ok(pagina)
    },
    programarFalha: (erro) => {
      resposta = falha(erro)
    },
    paginaInicial: async () => {
      chamadas.total += 1
      return resposta
    },
  }
}
