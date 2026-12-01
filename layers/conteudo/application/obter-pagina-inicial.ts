import { mapear, type Result } from '#layers/shared'
import { MAXIMO_DE_ARTIGOS, MAXIMO_DE_BANNERS, type PaginaInicial } from '../domain/pagina-inicial'
import type { ConteudoRepository, ErroDeConteudo } from '../domain/portas'

// T-0901 · REQ-09-01, REQ-09-12: repassa a porta, mas a tela nunca recebe mais de 3 banners nem
// mais de 3 artigos — mesmo que a porta mande mais (o schema já recusa mais de 3 banners; o caso
// de uso não confia nisso). Lista vazia é sucesso: o bloco correspondente some na tela.
export function obterPaginaInicial(
  repositorio: ConteudoRepository,
): Promise<Result<PaginaInicial, ErroDeConteudo>> {
  return repositorio.paginaInicial().then((resultado) =>
    mapear(resultado, (pagina) => ({
      ...pagina,
      banners: pagina.banners.slice(0, MAXIMO_DE_BANNERS),
      blog: pagina.blog.slice(0, MAXIMO_DE_ARTIGOS),
    })),
  )
}
