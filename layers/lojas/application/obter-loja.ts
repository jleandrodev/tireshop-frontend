import { falha, Slug, type Result } from '#layers/shared'
import { lojaNaoEncontrada, type ErroDeLojas, type LojaNaoEncontrada } from '../domain/erros'
import type { Loja } from '../domain/loja'
import type { LojaRepository } from '../domain/portas'

// T-1205 · REQ-12-23 (docs/domain/lojas.md): a página de loja. Slug fora do formato nem chega à
// porta — vira `LojaNaoEncontrada` direto (a página responde 404 do mesmo jeito), como o código
// vazio de `obterProduto` (T-0403).
export function obterLoja(
  repositorio: LojaRepository,
  slug: string,
): Promise<Result<Loja, LojaNaoEncontrada | ErroDeLojas>> {
  const valido = Slug.de(slug)
  if (!valido.ok) return Promise.resolve(falha(lojaNaoEncontrada(slug)))
  return repositorio.obter(valido.valor)
}
