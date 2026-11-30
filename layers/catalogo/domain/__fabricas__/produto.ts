import { Dinheiro, Imagem } from '#layers/shared'
import { Preco } from '../preco'
import type { ProdutoResumo } from '../produto-resumo'

// T-0303/T-0313 (docs/testing.md, "Fábricas"): um ProdutoResumo válido, em estoque e em
// promoção, com o selo de frete padrão ("Frete grátis Sul e Sudeste acima de R$ 1.000,00").
function umDinheiro(centavos: number): Dinheiro {
  const resultado = Dinheiro.deCentavos(centavos)
  if (!resultado.ok) throw new Error(`umProdutoResumo: ${resultado.erro.motivo}`)
  return resultado.valor
}

function umPreco(): Preco {
  const resultado = Preco.de({
    parcelado: { total: umDinheiro(60000), parcelas: 12, valorParcela: umDinheiro(5000) },
    aVista: { valor: umDinheiro(54000), descontoPercentual: 10 },
    de: umDinheiro(70000),
  })
  if (!resultado.ok) throw new Error(`umProdutoResumo: ${resultado.erro.motivo}`)
  return resultado.valor
}

function umaImagem(): Imagem {
  const resultado = Imagem.de({
    src: '/img/produtos/exemplo.webp',
    largura: 320,
    altura: 284,
    alt: 'Pneu Hankook Ventus Prime 2 K115 225/45 R17 91V',
  })
  if (!resultado.ok) throw new Error(`umProdutoResumo: ${resultado.erro.motivo}`)
  return resultado.valor
}

export function umProdutoResumo(sobrescritas: Partial<ProdutoResumo> = {}): ProdutoResumo {
  return {
    id: '3084',
    slug: 'pneu-hankook-ventus-prime-2-k115-225-45-r17-91v',
    nome: 'Pneu Hankook Ventus Prime 2 K115 225/45 R17 91V',
    imagem: umaImagem(),
    disponibilidade: 'em_estoque',
    promocao: true,
    tem360: false,
    preco: umPreco(),
    nota: 4.5,
    totalAvaliacoes: 31,
    frete: { regiao: 'Sul e Sudeste', valorMinimo: umDinheiro(100000) },
    ...sobrescritas,
  }
}
