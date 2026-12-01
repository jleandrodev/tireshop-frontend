import type { ErroDeContrato, ErroDeRede, Result } from '#layers/shared'
import type { Cep } from './cep'
import type { SimulacaoDeFrete, TipoDeEntrega } from './simulacao-de-frete'

// T-0407 · REQ-04-09 (docs/domain/entrega.md): a porta de saída do contexto. Entrega só conhece o
// identificador do produto (context-map.md: Entrega → Catálogo, `ProdutoId`), como texto.
export type ItemDaSimulacao = { readonly produtoId: string; readonly quantidade: number }

export type PedidoDeSimulacao = {
  readonly cep: Cep
  readonly itens: readonly ItemDaSimulacao[]
  readonly tipo: TipoDeEntrega
}

/** CEP que o servidor não conhece ou não atende (422 com `erros[].campo = "cep"`). */
export type CepNaoAtendido = {
  readonly tipo: 'CepNaoAtendido'
  readonly mensagem: string
}

export type ErroDeEntrega = ErroDeRede | ErroDeContrato | CepNaoAtendido

export type FreteGateway = {
  simular: (pedido: PedidoDeSimulacao) => Promise<Result<SimulacaoDeFrete, ErroDeEntrega>>
}
