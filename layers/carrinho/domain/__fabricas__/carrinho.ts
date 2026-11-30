import { Imagem } from '#layers/shared'
import type { ProdutoResumo } from '#layers/catalogo'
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
