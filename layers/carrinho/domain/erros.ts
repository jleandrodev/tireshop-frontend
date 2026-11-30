// T-0601 · REQ-06-01, REQ-06-02, REQ-06-03 (docs/domain/carrinho.md): os erros próprios deste
// contexto — `motivo` é um código curto (não uma frase: quem mostra a mensagem decide o texto),
// mesmo padrão de `MedidaInvalida` (Catálogo, T-0301).
export type MotivoDeQuantidadeInvalida = 'minimo' | 'maximo' | 'nao_inteira'

// T-0605: `mensagem` é opcional — só vem preenchida quando o erro nasce de uma recusa 422 da API
// (ela sabe algo que a validação local não sabe, ex.: estoque); a validação local não a usa.
export type QuantidadeInvalida = {
  readonly tipo: 'QuantidadeInvalida'
  readonly motivo: MotivoDeQuantidadeInvalida
  readonly mensagem?: string
}

export type ItemNaoEncontrado = {
  readonly tipo: 'ItemNaoEncontrado'
}

// T-0602 · REQ-06-02 (docs/domain/carrinho.md): produto sem estoque nunca entra no carrinho.
export type ProdutoIndisponivel = {
  readonly tipo: 'ProdutoIndisponivel'
  readonly mensagem?: string
}

export function quantidadeInvalida(
  motivo: MotivoDeQuantidadeInvalida,
  mensagem?: string,
): QuantidadeInvalida {
  return { tipo: 'QuantidadeInvalida', motivo, mensagem }
}

export function itemNaoEncontrado(): ItemNaoEncontrado {
  return { tipo: 'ItemNaoEncontrado' }
}

export function produtoIndisponivel(mensagem?: string): ProdutoIndisponivel {
  return { tipo: 'ProdutoIndisponivel', mensagem }
}
