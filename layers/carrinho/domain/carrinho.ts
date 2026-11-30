import { falha, ok, type Dinheiro, type Result } from '#layers/shared'
import type { ProdutoResumo } from '#layers/catalogo'
import {
  itemNaoEncontrado,
  quantidadeInvalida,
  type ItemNaoEncontrado,
  type QuantidadeInvalida,
} from './erros'

// T-0601 · REQ-06-01, REQ-06-02, REQ-06-03 (docs/domain/carrinho.md): agregado imutável — cada
// intenção devolve um `Result` com um novo `Carrinho`, nunca muta o atual. Um item por produto
// (a chave do mapa é `produto.id`); o cálculo de preço é do servidor (fora do escopo), por isso
// não existe método que some preço — só `quantidadeTotal()`. `Totais` é só dado recebido: o
// front nunca soma `Dinheiro` para chegar nele.
export type ItemCarrinho = {
  readonly produto: ProdutoResumo
  readonly quantidade: number
}

export type Totais = {
  readonly aVista: Dinheiro
  readonly parcelado: {
    readonly total: Dinheiro
    readonly parcelas: number
    readonly valorParcela: Dinheiro
  }
  readonly quantidade: number
}

const QUANTIDADE_MINIMA = 1
const QUANTIDADE_MAXIMA = 8

// T-0603: exportada pra `alterarQuantidade` (aplicação) validar sem duplicar a regra — a
// validação não depende do estado do carrinho, só do valor pedido.
export function validarQuantidade(quantidade: number): QuantidadeInvalida | undefined {
  if (!Number.isInteger(quantidade)) return quantidadeInvalida('nao_inteira')
  if (quantidade < QUANTIDADE_MINIMA) return quantidadeInvalida('minimo')
  if (quantidade > QUANTIDADE_MAXIMA) return quantidadeInvalida('maximo')
  return undefined
}

export class Carrinho {
  private constructor(private readonly itens: ReadonlyMap<string, ItemCarrinho>) {}

  static vazio(): Carrinho {
    return new Carrinho(new Map())
  }

  estaVazio(): boolean {
    return this.itens.size === 0
  }

  quantidadeTotal(): number {
    let total = 0
    for (const item of this.itens.values()) total += item.quantidade
    return total
  }

  // T-0601: `quantidade` aqui é quanto somar, não o total — por isso não falha quando só PARTE
  // cabe (7 + 2 fica em 8, o que couber); só falha quando já não há espaço nenhum (já em 8).
  adicionar(produto: ProdutoResumo, quantidade = 1): Result<Carrinho, QuantidadeInvalida> {
    const quantidadeAtual = this.itens.get(produto.id)?.quantidade ?? 0
    if (quantidadeAtual >= QUANTIDADE_MAXIMA) return falha(quantidadeInvalida('maximo'))

    const novaQuantidade = Math.min(quantidadeAtual + quantidade, QUANTIDADE_MAXIMA)
    const itens = new Map(this.itens)
    itens.set(produto.id, { produto, quantidade: novaQuantidade })
    return ok(new Carrinho(itens))
  }

  alterarQuantidade(
    produtoId: string,
    quantidade: number,
  ): Result<Carrinho, QuantidadeInvalida | ItemNaoEncontrado> {
    const existente = this.itens.get(produtoId)
    if (!existente) return falha(itemNaoEncontrado())

    const erro = validarQuantidade(quantidade)
    if (erro) return falha(erro)

    const itens = new Map(this.itens)
    itens.set(produtoId, { ...existente, quantidade })
    return ok(new Carrinho(itens))
  }

  remover(produtoId: string): Result<Carrinho, ItemNaoEncontrado> {
    if (!this.itens.has(produtoId)) return falha(itemNaoEncontrado())

    const itens = new Map(this.itens)
    itens.delete(produtoId)
    return ok(new Carrinho(itens))
  }
}
