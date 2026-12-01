import { inject, type InjectionKey } from 'vue'
import type { Result } from '#layers/shared'
import { listarLojas } from '../../application/listar-lojas'
import { obterLoja } from '../../application/obter-loja'
import type { ErroDeLojas, LojaNaoEncontrada } from '../../domain/erros'
import type { HubDeLojas } from '../../domain/hub-de-lojas'
import type { Loja } from '../../domain/loja'
import type { LojaRepository } from '../../domain/portas'

// T-1212 · REQ-12-24 (ADR 0002, ADR 0009): o `LojaRepository` nasce num lugar só
// (app/plugins/11.lojas.ts) e chega aqui por injeção — nunca por `criarHttpLojaRepository` direto
// numa tela. O contexto não enxerga o e-commerce: o lint reprova import de Carrinho, Entrega e
// Conteúdo em `layers/lojas/` (eslint.config.mjs).
export const SIMBOLO_LOJA_REPOSITORY: InjectionKey<LojaRepository> = Symbol('lojaRepository')

export type CasosDeUsoDeLojas = {
  listarLojas: () => Promise<Result<HubDeLojas, ErroDeLojas>>
  obterLoja: (slug: string) => Promise<Result<Loja, LojaNaoEncontrada | ErroDeLojas>>
}

export function useLojas(): CasosDeUsoDeLojas {
  const repositorio = inject(SIMBOLO_LOJA_REPOSITORY)
  if (!repositorio) {
    throw new Error('useLojas: nenhum LojaRepository foi fornecido (ver app/plugins/11.lojas.ts)')
  }
  return {
    listarLojas: () => listarLojas(repositorio),
    obterLoja: (slug) => obterLoja(repositorio, slug),
  }
}
