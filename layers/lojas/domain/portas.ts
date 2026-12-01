import type { Result, Slug } from '#layers/shared'
import type { ErroDeLojas, LojaNaoEncontrada } from './erros'
import type { HubDeLojas } from './hub-de-lojas'
import type { Loja } from './loja'

// T-1205 · REQ-12-01, REQ-12-23 (docs/domain/lojas.md, "Porta"): a porta de saída do contexto.
// `obter` recebe o slug já validado (o caso de uso barra o formato inválido antes).
export type LojaRepository = {
  listar: () => Promise<Result<HubDeLojas, ErroDeLojas>>
  obter: (slug: Slug) => Promise<Result<Loja, LojaNaoEncontrada | ErroDeLojas>>
}
