import type { ItemNaoEncontrado, ProdutoIndisponivel, QuantidadeInvalida } from '../domain/erros'
import type { ErroDeCarrinho } from '../domain/portas'

// T-0607 · REQ-06-07, REQ-06-13: a frase que o minicart mostra para cada erro. A recusa da API
// (422) traz a própria mensagem e ela vence; o resto usa o texto fixo da spec (seção 5).
export const MENSAGEM_DE_REDE = 'Não foi possível atualizar o carrinho. Tente de novo.'

export function mensagemDoErro(
  erro: ErroDeCarrinho | QuantidadeInvalida | ProdutoIndisponivel | ItemNaoEncontrado,
): string {
  switch (erro.tipo) {
    case 'QuantidadeInvalida':
      if (erro.mensagem) return erro.mensagem
      return erro.motivo === 'maximo'
        ? 'Você pode levar até 8 pneus de cada modelo.'
        : 'Escolha uma quantidade de 1 a 8.'
    case 'ProdutoIndisponivel':
      return erro.mensagem ?? 'Este pneu está sem estoque.'
    case 'ItemNaoEncontrado':
    case 'NaoEncontrado':
      return 'Este pneu já não está no carrinho.'
    case 'ErroDeValidacao':
      return erro.campos[0]?.mensagem ?? MENSAGEM_DE_REDE
    default:
      return MENSAGEM_DE_REDE
  }
}
