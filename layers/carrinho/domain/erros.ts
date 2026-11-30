// T-0601 · REQ-06-01, REQ-06-02, REQ-06-03 (docs/domain/carrinho.md): os erros próprios deste
// contexto — `motivo` é um código curto (não uma frase: quem mostra a mensagem decide o texto),
// mesmo padrão de `MedidaInvalida` (Catálogo, T-0301).
export type MotivoDeQuantidadeInvalida = 'minimo' | 'maximo' | 'nao_inteira'

export type QuantidadeInvalida = {
  readonly tipo: 'QuantidadeInvalida'
  readonly motivo: MotivoDeQuantidadeInvalida
}

export type ItemNaoEncontrado = {
  readonly tipo: 'ItemNaoEncontrado'
}

// T-0602 · REQ-06-02 (docs/domain/carrinho.md): produto sem estoque nunca entra no carrinho.
export type ProdutoIndisponivel = {
  readonly tipo: 'ProdutoIndisponivel'
}

export function quantidadeInvalida(motivo: MotivoDeQuantidadeInvalida): QuantidadeInvalida {
  return { tipo: 'QuantidadeInvalida', motivo }
}

export function itemNaoEncontrado(): ItemNaoEncontrado {
  return { tipo: 'ItemNaoEncontrado' }
}

export function produtoIndisponivel(): ProdutoIndisponivel {
  return { tipo: 'ProdutoIndisponivel' }
}
