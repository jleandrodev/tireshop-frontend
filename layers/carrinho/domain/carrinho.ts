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
// T-0604: `subtotalAVista` é opcional — um item criado localmente (`adicionar`) ainda não passou
// pela API, que é quem calcula; só chega preenchido quando o item vem de `Carrinho.de` (mapper).
export type ItemCarrinho = {
  readonly produto: ProdutoResumo
  readonly quantidade: number
  readonly subtotalAVista?: Dinheiro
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

// T-0425: publicadas — a página de produto passa os limites ao `SeletorQuantidade` do Catálogo
// (que não conhece o Carrinho); a regra de 1 a 8 continua morando aqui.
export const QUANTIDADE_MINIMA = 1
export const QUANTIDADE_MAXIMA = 8

// T-0603: exportada pra `alterarQuantidade` (aplicação) validar sem duplicar a regra — a
// validação não depende do estado do carrinho, só do valor pedido.
export function validarQuantidade(quantidade: number): QuantidadeInvalida | undefined {
  if (!Number.isInteger(quantidade)) return quantidadeInvalida('nao_inteira')
  if (quantidade < QUANTIDADE_MINIMA) return quantidadeInvalida('minimo')
  if (quantidade > QUANTIDADE_MAXIMA) return quantidadeInvalida('maximo')
  return undefined
}

export class Carrinho {
  // T-0604: campo renomeado de `itens` pra `porProduto` — libera `itens()` como o método público
  // que lê a lista (pro mapper e pra tela, ex.: Minicart, T-0609); `totaisDaApi` só existe quando
  // o carrinho vem da API (`Carrinho.de`), nunca em `vazio()`.
  private constructor(
    private readonly porProduto: ReadonlyMap<string, ItemCarrinho>,
    private readonly totaisDaApi?: Totais,
  ) {}

  static vazio(): Carrinho {
    return new Carrinho(new Map())
  }

  // T-0604: reconstrói o agregado a partir de dados já validados (schema + mapper) — não
  // revalida nada, confia em quem chamou.
  static de(itens: readonly ItemCarrinho[], totais: Totais): Carrinho {
    const porProduto = new Map(itens.map((item) => [item.produto.id, item] as const))
    return new Carrinho(porProduto, totais)
  }

  itens(): readonly ItemCarrinho[] {
    return [...this.porProduto.values()]
  }

  totais(): Totais | undefined {
    return this.totaisDaApi
  }

  estaVazio(): boolean {
    return this.porProduto.size === 0
  }

  quantidadeTotal(): number {
    let total = 0
    for (const item of this.porProduto.values()) total += item.quantidade
    return total
  }

  // T-0601: `quantidade` aqui é quanto somar, não o total — por isso não falha quando só PARTE
  // cabe (7 + 2 fica em 8, o que couber); só falha quando já não há espaço nenhum (já em 8).
  adicionar(produto: ProdutoResumo, quantidade = 1): Result<Carrinho, QuantidadeInvalida> {
    const quantidadeAtual = this.porProduto.get(produto.id)?.quantidade ?? 0
    if (quantidadeAtual >= QUANTIDADE_MAXIMA) return falha(quantidadeInvalida('maximo'))

    const novaQuantidade = Math.min(quantidadeAtual + quantidade, QUANTIDADE_MAXIMA)
    const porProduto = new Map(this.porProduto)
    porProduto.set(produto.id, { produto, quantidade: novaQuantidade })
    return ok(new Carrinho(porProduto, this.totaisDaApi))
  }

  alterarQuantidade(
    produtoId: string,
    quantidade: number,
  ): Result<Carrinho, QuantidadeInvalida | ItemNaoEncontrado> {
    const existente = this.porProduto.get(produtoId)
    if (!existente) return falha(itemNaoEncontrado())

    const erro = validarQuantidade(quantidade)
    if (erro) return falha(erro)

    const porProduto = new Map(this.porProduto)
    porProduto.set(produtoId, { ...existente, quantidade })
    return ok(new Carrinho(porProduto, this.totaisDaApi))
  }

  remover(produtoId: string): Result<Carrinho, ItemNaoEncontrado> {
    if (!this.porProduto.has(produtoId)) return falha(itemNaoEncontrado())

    const porProduto = new Map(this.porProduto)
    porProduto.delete(produtoId)
    return ok(new Carrinho(porProduto, this.totaisDaApi))
  }
}
