import { falha, Slug, type Result } from '#layers/shared'
import type { PaginaEmBlocos } from '../domain/pagina-em-blocos'
import {
  paginaNaoEncontrada,
  type ConteudoRepository,
  type ErroDeConteudo,
  type PaginaNaoEncontrada,
} from '../domain/portas'

// T-2103 · REQ-21-02, REQ-21-05: uma landing page pelo slug da URL. Slug com formato inválido nem
// chega à porta — é uma página que não existe (404), como em `obterPolitica`.
export function obterPaginaEmBlocos(
  repositorio: ConteudoRepository,
  slug: string,
): Promise<Result<PaginaEmBlocos, PaginaNaoEncontrada | ErroDeConteudo>> {
  const valido = Slug.de(slug)
  if (!valido.ok) return Promise.resolve(falha(paginaNaoEncontrada(slug)))
  return repositorio.pagina(valido.valor)
}
