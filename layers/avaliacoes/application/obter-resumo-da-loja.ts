import type { Result } from '#layers/shared'
import type { AvaliacoesGateway, ErroDeAvaliacoes } from '../domain/portas'
import type { ResumoAvaliacoes } from '../domain/resumo-avaliacoes'

// T-0703 · REQ-07-02, REQ-07-07: a nota geral da loja e os depoimentos da faixa "O que dizem os
// clientes". A falha volta como `Result`; quem usa a faixa a esconde.
export function obterResumoDaLoja(
  gateway: AvaliacoesGateway,
): Promise<Result<ResumoAvaliacoes, ErroDeAvaliacoes>> {
  return gateway.resumoDaLoja()
}
