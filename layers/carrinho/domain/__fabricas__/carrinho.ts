import { Dinheiro, Imagem } from '#layers/shared'
import { Preco, type ProdutoResumo } from '#layers/catalogo'
import { Carrinho } from '../carrinho'

// T-0601 (docs/testing.md, "Fábricas"): um `ProdutoResumo` de prova sem precisar do fabricante
// de verdade do Catálogo — só o `import type` cruza o contexto (apagado em tempo de build, sem
// precisar de alias novo no projeto "unidade" do vitest); o valor é montado aqui mesmo.
export function umProdutoDeCarrinho(sobrescritas: Partial<ProdutoResumo> = {}): ProdutoResumo {
  const imagem = Imagem.de({
    src: '/img/produtos/pneu-de-prova.webp',
    largura: 300,
    altura: 300,
    alt: 'Pneu de prova',
  })
  if (!imagem.ok) throw new Error('imagem de prova inválida')
  return {
    id: '3084',
    slug: 'pneu-de-prova',
    nome: 'Pneu de prova',
    imagem: imagem.valor,
    disponibilidade: 'em_estoque',
    promocao: false,
    tem360: false,
    ...sobrescritas,
  }
}

export function umCarrinho(): Carrinho {
  return Carrinho.vazio()
}

function centavos(valor: number): Dinheiro {
  const resultado = Dinheiro.deCentavos(valor)
  if (!resultado.ok) throw new Error('dinheiro de prova inválido')
  return resultado.valor
}

// T-0609: o mesmo carrinho de `mocks/fixtures/carrinho.json` (o 3084, quantidade 2, com os totais
// que o backend mandou), montado sem passar pelo adaptador — `ui/` não importa `adapters/`.
export const NOME_DO_3084 =
  'Pneu Hankook Ventus Prime 2 K115 225/45 R17 91V (Pneu Original Hyundai i30 e VW Golf)'

export function umCarrinhoComoDaApi(): Carrinho {
  const preco = Preco.de({
    parcelado: { total: centavos(52900), parcelas: 12, valorParcela: centavos(4408) },
    aVista: { valor: centavos(50255), descontoPercentual: 5 },
    de: centavos(62000),
  })
  if (!preco.ok) throw new Error('preço de prova inválido')
  const produto = umProdutoDeCarrinho({ nome: NOME_DO_3084, preco: preco.valor })
  return Carrinho.de([{ produto, quantidade: 2, subtotalAVista: centavos(100510) }], {
    aVista: centavos(100510),
    parcelado: { total: centavos(105800), parcelas: 12, valorParcela: centavos(8817) },
    quantidade: 2,
  })
}
