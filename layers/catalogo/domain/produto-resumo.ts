import type { Dinheiro, Imagem } from '#layers/shared'
import type { Preco } from './preco'

// T-0303/T-0313 · REQ-03-03, REQ-03-04 (docs/domain/catalogo.md): o que o card da listagem
// precisa — um read-model montado de dados já válidos (preço, nota), sem invariante própria,
// mesmo padrão de `Navegacao` (funções livres, não métodos de classe). `id`, `slug`, `nome`,
// `imagem`, `promocao` e `tem360` entraram na T-0313, para o `CardProduto`; `marca` e os demais
// campos de exibição (docs/api/openapi.yaml, ProdutoResumo) entram quando alguma tela precisar.
export type Disponibilidade = 'em_estoque' | 'sem_estoque'

export type SeloFrete = {
  readonly regiao: string
  readonly valorMinimo: Dinheiro
}

// T-0811 · REQ-08-03: `marca` e `medida` entram com o seletor do Comparar ("Hankook · 225/45 R17").
// Opcionais: quem monta um resumo de outro jeito (`Produto.resumo()`, fábricas de outros
// contextos) não precisa deles; o mapper da API sempre os traz.
export type ProdutoResumo = {
  readonly id: string
  readonly slug: string
  readonly nome: string
  readonly marca?: { readonly slug: string; readonly nome: string }
  readonly medida?: { readonly rotulo: string }
  readonly imagem: Imagem
  readonly disponibilidade: Disponibilidade
  readonly promocao: boolean
  readonly tem360: boolean
  readonly preco?: Preco
  readonly nota?: number
  readonly totalAvaliacoes?: number
  readonly frete?: SeloFrete
}

export function podeComprar(produto: ProdutoResumo): boolean {
  return produto.disponibilidade === 'em_estoque'
}

export function mostraPreco(produto: ProdutoResumo): boolean {
  return produto.disponibilidade === 'em_estoque'
}

export function seloFrete(produto: ProdutoResumo): string | undefined {
  if (!produto.frete) return undefined
  return `Frete grátis ${produto.frete.regiao} acima de ${produto.frete.valorMinimo.formatar()}`
}

export function estrelasCheias(produto: ProdutoResumo): number | undefined {
  return produto.nota === undefined ? undefined : Math.round(produto.nota)
}

export function textoDaAvaliacao(produto: ProdutoResumo): string | undefined {
  if (produto.nota === undefined) return undefined
  const nota = produto.nota.toLocaleString('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
  return `Nota ${nota} de 5, em ${produto.totalAvaliacoes ?? 0} avaliações`
}
