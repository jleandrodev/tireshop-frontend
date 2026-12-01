import { falha, Slug, type Result } from '#layers/shared'
import type { Politica } from '../domain/politica'
import {
  paginaNaoEncontrada,
  type ConteudoRepository,
  type ErroDeConteudo,
  type PaginaNaoEncontrada,
} from '../domain/portas'

// T-1003 · REQ-10-01, REQ-10-10: uma política pelo slug da URL. Slug com formato inválido nem
// chega à porta — é uma página que não existe (404), não um erro de rede.
export function obterPolitica(
  repositorio: ConteudoRepository,
  slug: string,
): Promise<Result<Politica, PaginaNaoEncontrada | ErroDeConteudo>> {
  const valido = Slug.de(slug)
  if (!valido.ok) return Promise.resolve(falha(paginaNaoEncontrada(slug)))
  return repositorio.politica(valido.valor)
}
