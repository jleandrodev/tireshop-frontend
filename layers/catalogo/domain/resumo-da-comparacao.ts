import { MINIMO_DA_COMPARACAO } from './comparacao'
import type { Produto } from './produto'

// T-0804 · REQ-08-13: o "Qual escolher?" do acordeão "Para decidir" — três destaques calculados só
// sobre os pneus escolhidos. A regra é a do protótipo (comparar.js), registrada como premissa: a
// regra editorial é do cliente (dúvida D5 do PRD), por isso o resumo sai marcado `ilustrativo`.
// Empate fica com o primeiro na ordem escolhida. Sem estoque não concorre ao menor preço; sem
// avaliação, ao melhor avaliado; sem índice de carga, ao maior índice.

export type TipoDeDestaque = 'menorPreco' | 'melhorAvaliado' | 'maiorIndiceDeCarga'

export type DestaqueDoResumo = {
  readonly tipo: TipoDeDestaque
  readonly rotulo: string
  readonly produtoId: string
  readonly nome: string
  readonly valor: string
}

export type ResumoDaComparacao = {
  readonly ilustrativo: true
  readonly destaques: readonly DestaqueDoResumo[]
}

type Candidato = { readonly produto: Produto; readonly numero: number; readonly valor: string }

function formatarNota(nota: number): string {
  return nota.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
}

/** O primeiro com o melhor número; `melhor(a, b)` diz se `a` supera `b` (estritamente). */
function escolher(
  candidatos: readonly Candidato[],
  melhor: (a: number, b: number) => boolean,
): Candidato | undefined {
  let escolhido: Candidato | undefined
  for (const candidato of candidatos) {
    if (!escolhido || melhor(candidato.numero, escolhido.numero)) escolhido = candidato
  }
  return escolhido
}

function destaque(
  tipo: TipoDeDestaque,
  rotulo: string,
  candidato: Candidato | undefined,
): DestaqueDoResumo[] {
  if (!candidato) return []
  const { produto, valor } = candidato
  return [{ tipo, rotulo, produtoId: produto.id, nome: produto.nome, valor }]
}

export function resumoDaComparacao(produtos: readonly Produto[]): ResumoDaComparacao {
  if (produtos.length < MINIMO_DA_COMPARACAO) return { ilustrativo: true, destaques: [] }

  const porPreco = produtos.flatMap((produto): Candidato[] => {
    if (!produto.mostraPreco() || !produto.preco) return []
    const { valor } = produto.preco.aVista
    return [{ produto, numero: valor.centavos, valor: `${valor.formatar()} à vista` }]
  })
  const porNota = produtos.flatMap((produto): Candidato[] => {
    if (!produto.temAvaliacao() || produto.nota === undefined) return []
    return [{ produto, numero: produto.nota, valor: `${formatarNota(produto.nota)} de 5` }]
  })
  const porCarga = produtos.flatMap((produto): Candidato[] => {
    if (!produto.indiceCarga) return []
    const { kg } = produto.indiceCarga
    return [{ produto, numero: kg, valor: `até ${kg} kg` }]
  })

  return {
    ilustrativo: true,
    destaques: [
      ...destaque(
        'menorPreco',
        'Menor preço:',
        escolher(porPreco, (a, b) => a < b),
      ),
      ...destaque(
        'melhorAvaliado',
        'Melhor avaliado:',
        escolher(porNota, (a, b) => a > b),
      ),
      ...destaque(
        'maiorIndiceDeCarga',
        'Maior índice de carga:',
        escolher(porCarga, (a, b) => a > b),
      ),
    ],
  }
}
