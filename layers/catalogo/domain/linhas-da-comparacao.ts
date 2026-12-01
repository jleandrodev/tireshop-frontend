import { plural } from '#layers/shared'
import type { Produto } from './produto'
import { seloFrete } from './produto-resumo'

// T-0802 · REQ-08-07, REQ-08-12 (docs/api/endpoints/catalogo.md, "GET /produtos/comparar"): as 15
// linhas de valor da tabela do Comparar, montadas a partir dos produtos — função pura, sem tela.
// Cada célula traz o texto (e o detalhe, a segunda linha menor), e, quando a linha é comparável
// (critério `menor` ou `maior`), o número usado para achar o melhor valor (T-0803). Valor ausente
// é "—". Treadwear, tração, temperatura e construção são lidos de `ficha`, pelo rótulo (Pendência:
// campos próprios no contrato). A etiqueta do INMETRO e as ações não estão aqui: são linhas fixas
// da tela (T-0812).

export const SEM_VALOR = '—'

export type CriterioDaLinha = 'menor' | 'maior' | 'nenhum'

export type ChaveDaLinha =
  | 'precoAVista'
  | 'parcelado'
  | 'frete'
  | 'medida'
  | 'indiceCarga'
  | 'indiceVelocidade'
  | 'treadwear'
  | 'tracao'
  | 'temperatura'
  | 'construcao'
  | 'desenho'
  | 'runFlat'
  | 'garantia'
  | 'nota'
  | 'fotos360'

export type CelulaDaComparacao = {
  readonly produtoId: string
  readonly texto: string
  readonly detalhe?: string
  /** Só nas linhas comparáveis, e só quando há valor. */
  readonly valor?: number
}

export type LinhaDaComparacao = {
  readonly chave: ChaveDaLinha
  readonly rotulo: string
  readonly criterio: CriterioDaLinha
  readonly celulas: readonly CelulaDaComparacao[]
}

type Celula = Omit<CelulaDaComparacao, 'produtoId'>

type DefinicaoDaLinha = {
  readonly chave: ChaveDaLinha
  readonly rotulo: string
  readonly criterio: CriterioDaLinha
  readonly celula: (produto: Produto) => Celula
}

function daFicha(produto: Produto, rotulo: string): string | undefined {
  const valor = produto.ficha.find((linha) => linha.rotulo === rotulo)?.valor.trim()
  return valor ? valor : undefined
}

function textoOuSemValor(texto: string | undefined): Celula {
  return { texto: texto ?? SEM_VALOR }
}

function simOuNao(valor: boolean): Celula {
  return { texto: valor ? 'Sim' : 'Não' }
}

function formatarNota(nota: number): string {
  return nota.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
}

const DEFINICOES: readonly DefinicaoDaLinha[] = [
  {
    chave: 'precoAVista',
    rotulo: 'Preço à vista',
    criterio: 'menor',
    celula: (produto) => {
      if (!produto.mostraPreco() || !produto.preco) return { texto: SEM_VALOR }
      const { valor, descontoPercentual } = produto.preco.aVista
      return {
        texto: valor.formatar(),
        detalhe:
          descontoPercentual > 0
            ? `${descontoPercentual}% de desconto no Pix, boleto ou 1x no cartão`
            : undefined,
        valor: valor.centavos,
      }
    },
  },
  {
    chave: 'parcelado',
    rotulo: 'Parcelado',
    criterio: 'nenhum',
    celula: (produto) => {
      if (!produto.mostraPreco() || !produto.preco) return { texto: SEM_VALOR }
      const { parcelas, valorParcela, total } = produto.preco.parcelado
      return {
        texto: `${parcelas}x de ${valorParcela.formatar()} sem juros`,
        detalhe: `Total ${total.formatar()}`,
      }
    },
  },
  {
    chave: 'frete',
    rotulo: 'Frete',
    criterio: 'nenhum',
    celula: (produto) => textoOuSemValor(seloFrete(produto.resumo())),
  },
  {
    chave: 'medida',
    rotulo: 'Medida',
    criterio: 'nenhum',
    celula: (produto) => ({ texto: produto.medida.rotulo }),
  },
  {
    chave: 'indiceCarga',
    rotulo: 'Índice de carga',
    criterio: 'maior',
    celula: (produto) => {
      const indice = produto.indiceCarga
      if (!indice) return { texto: SEM_VALOR }
      return { texto: `${indice.codigo}: até ${indice.kg} kg por pneu`, valor: indice.kg }
    },
  },
  {
    chave: 'indiceVelocidade',
    rotulo: 'Índice de velocidade',
    criterio: 'maior',
    celula: (produto) => {
      const indice = produto.indiceVelocidade
      if (!indice) return { texto: SEM_VALOR }
      return { texto: `${indice.codigo}: até ${indice.kmh} km/h`, valor: indice.kmh }
    },
  },
  {
    chave: 'treadwear',
    rotulo: 'Treadwear (durabilidade)',
    criterio: 'maior',
    celula: (produto) => {
      const texto = daFicha(produto, 'Treadwear')
      if (!texto) return { texto: SEM_VALOR }
      const numero = Number(texto)
      return Number.isFinite(numero) ? { texto, valor: numero } : { texto }
    },
  },
  {
    chave: 'tracao',
    rotulo: 'Tração',
    criterio: 'nenhum',
    celula: (produto) => textoOuSemValor(daFicha(produto, 'Tração')),
  },
  {
    chave: 'temperatura',
    rotulo: 'Temperatura',
    criterio: 'nenhum',
    celula: (produto) => textoOuSemValor(daFicha(produto, 'Temperatura')),
  },
  {
    chave: 'construcao',
    rotulo: 'Construção',
    criterio: 'nenhum',
    celula: (produto) => textoOuSemValor(daFicha(produto, 'Construção')),
  },
  {
    chave: 'desenho',
    rotulo: 'Desenho',
    criterio: 'nenhum',
    celula: (produto) => textoOuSemValor(produto.desenho),
  },
  {
    chave: 'runFlat',
    rotulo: 'Run flat',
    criterio: 'nenhum',
    celula: (produto) => simOuNao(produto.runFlat),
  },
  {
    chave: 'garantia',
    rotulo: 'Garantia',
    criterio: 'nenhum',
    celula: (produto) => textoOuSemValor(produto.garantia),
  },
  {
    chave: 'nota',
    rotulo: 'Nota dos clientes',
    criterio: 'maior',
    celula: (produto) => {
      if (!produto.temAvaliacao() || produto.nota === undefined) return { texto: SEM_VALOR }
      return {
        texto: `${formatarNota(produto.nota)} de 5`,
        detalhe: plural(produto.totalAvaliacoes ?? 0, 'avaliação', 'avaliações'),
        valor: produto.nota,
      }
    },
  },
  {
    chave: 'fotos360',
    rotulo: 'Fotos em 360°',
    criterio: 'nenhum',
    celula: (produto) => simOuNao(produto.tem360),
  },
]

export function linhasDaComparacao(produtos: readonly Produto[]): readonly LinhaDaComparacao[] {
  return DEFINICOES.map(({ chave, rotulo, criterio, celula }) => ({
    chave,
    rotulo,
    criterio,
    celulas: produtos.map((produto) => ({ produtoId: produto.id, ...celula(produto) })),
  }))
}
