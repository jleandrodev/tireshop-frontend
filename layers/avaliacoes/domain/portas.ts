import type { ErroDeContrato, ErroDeRede, Pagina, Result } from '#layers/shared'
import type { Avaliacao } from './avaliacao'
import type { ResumoAvaliacoes } from './resumo-avaliacoes'

// T-0703 · REQ-07-02, REQ-07-03, REQ-07-07 (docs/domain/avaliacoes.md, ADR 0012): a porta de saída
// do contexto. Avaliações só conhece o identificador do produto (context-map.md: Avaliações →
// Catálogo, `ProdutoId`), como texto. A lista fala em **página** (a 1ª é a 7ª à 11ª avaliação);
// `deslocamento` e `limite` são detalhe do contrato e ficam no adaptador (spec 07, seção 4).
export type ErroDeAvaliacoes = ErroDeRede | ErroDeContrato

export type AvaliacoesGateway = {
  resumoDaLoja: () => Promise<Result<ResumoAvaliacoes, ErroDeAvaliacoes>>
  resumoDoProduto: (produtoId: string) => Promise<Result<ResumoAvaliacoes, ErroDeAvaliacoes>>
  doProduto: (
    produtoId: string,
    pagina: number,
  ) => Promise<Result<Pagina<Avaliacao>, ErroDeAvaliacoes>>
}
