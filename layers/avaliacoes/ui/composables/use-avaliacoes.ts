import { inject, type InjectionKey } from 'vue'
import type { ErroDeValidacao, Pagina, Result } from '#layers/shared'
import { listarAvaliacoesDoProduto } from '../../application/listar-avaliacoes-do-produto'
import { obterResumoDaLoja } from '../../application/obter-resumo-da-loja'
import { obterResumoDoProduto } from '../../application/obter-resumo-do-produto'
import type { Avaliacao } from '../../domain/avaliacao'
import type { AvaliacoesGateway, ErroDeAvaliacoes } from '../../domain/portas'
import type { ResumoAvaliacoes } from '../../domain/resumo-avaliacoes'

// T-0710 · REQ-07-07 (ADR 0002, ADR 0007): o `AvaliacoesGateway` nasce num lugar só
// (app/plugins/15.avaliacoes.ts) e chega aqui por injeção — nunca por `criarHttpAvaliacoesGateway`
// direto numa tela.
export const SIMBOLO_AVALIACOES_GATEWAY: InjectionKey<AvaliacoesGateway> =
  Symbol('avaliacoesGateway')

export type CasosDeUsoDeAvaliacoes = {
  obterResumoDaLoja: () => Promise<Result<ResumoAvaliacoes, ErroDeAvaliacoes>>
  obterResumoDoProduto: (
    produtoId: string,
  ) => Promise<Result<ResumoAvaliacoes, ErroDeAvaliacoes | ErroDeValidacao>>
  listarAvaliacoesDoProduto: (
    produtoId: string,
    pagina: number,
  ) => Promise<Result<Pagina<Avaliacao>, ErroDeAvaliacoes | ErroDeValidacao>>
}

export function useAvaliacoes(): CasosDeUsoDeAvaliacoes {
  const gateway = inject(SIMBOLO_AVALIACOES_GATEWAY)
  if (!gateway) {
    throw new Error(
      'useAvaliacoes: nenhum AvaliacoesGateway foi fornecido (ver app/plugins/15.avaliacoes.ts)',
    )
  }
  return {
    obterResumoDaLoja: () => obterResumoDaLoja(gateway),
    obterResumoDoProduto: (produtoId) => obterResumoDoProduto(gateway, produtoId),
    listarAvaliacoesDoProduto: (produtoId, pagina) =>
      listarAvaliacoesDoProduto(gateway, produtoId, pagina),
  }
}
