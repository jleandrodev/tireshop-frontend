import { falha, ok, Pagina, type Result } from '#layers/shared'
import {
  avaliacoesEmSequencia,
  umResumoDaLojaComoDaApi,
  umResumoDoProdutoComoDaApi,
} from '../../domain/__fabricas__/avaliacao'
import type { Avaliacao } from '../../domain/avaliacao'
import { AVALIACOES_NO_CARROSSEL, AVALIACOES_POR_VEZ } from '../../domain/fatia-de-avaliacoes'
import type { AvaliacoesGateway, ErroDeAvaliacoes } from '../../domain/portas'
import type { ResumoAvaliacoes } from '../../domain/resumo-avaliacoes'

// T-0703 (docs/testing.md, "Portas falsas"): em memória. Por padrão responde como o mock do 3084:
// a loja com nota 4,8 e 12.400 avaliações; o produto com nota 4,9, 31 avaliações e 6 destaques; a
// lista com 25 avaliações (da 7ª à 31ª), 5 por página. Guarda as chamadas; `segurar()` deixa as
// respostas pendentes até `soltar()`; as falhas programadas valem para a próxima chamada daquele
// método (`programarFalha...`) ou para todas (`{ sempre: true }`).
type Metodo = 'resumoDaLoja' | 'resumoDoProduto' | 'doProduto'

export type ChamadaDeAvaliacoes =
  | { readonly metodo: 'resumoDaLoja' }
  | { readonly metodo: 'resumoDoProduto'; readonly produtoId: string }
  | { readonly metodo: 'doProduto'; readonly produtoId: string; readonly pagina: number }

export type AvaliacoesGatewayFalso = AvaliacoesGateway & {
  programarResumoDaLoja: (resumo: ResumoAvaliacoes) => void
  programarResumoDoProduto: (resumo: ResumoAvaliacoes) => void
  /** A lista inteira do produto (as que vêm depois do carrossel), e o total que a API diria. */
  programarLista: (avaliacoes: readonly Avaliacao[], total: number) => void
  programarFalha: (metodo: Metodo, erro: ErroDeAvaliacoes, opcoes?: { sempre?: boolean }) => void
  segurar: () => void
  soltar: () => void
  readonly chamadas: ChamadaDeAvaliacoes[]
}

export function criarAvaliacoesGatewayFalso(): AvaliacoesGatewayFalso {
  let resumoDaLoja = umResumoDaLojaComoDaApi()
  let resumoDoProduto = umResumoDoProdutoComoDaApi()
  let lista: readonly Avaliacao[] = avaliacoesEmSequencia(25, AVALIACOES_NO_CARROSSEL + 1)
  let total = 31
  const falhas = new Map<Metodo, { erro: ErroDeAvaliacoes; sempre: boolean }>()
  const chamadas: ChamadaDeAvaliacoes[] = []
  let pendente: Promise<void> | undefined
  let liberar: (() => void) | undefined

  async function responder<T>(
    metodo: Metodo,
    sucesso: () => T,
  ): Promise<Result<T, ErroDeAvaliacoes>> {
    if (pendente) await pendente
    const programada = falhas.get(metodo)
    if (programada) {
      if (!programada.sempre) falhas.delete(metodo)
      return falha(programada.erro)
    }
    return ok(sucesso())
  }

  return {
    chamadas,
    programarResumoDaLoja: (resumo) => {
      resumoDaLoja = resumo
    },
    programarResumoDoProduto: (resumo) => {
      resumoDoProduto = resumo
    },
    programarLista: (avaliacoes, novoTotal) => {
      lista = avaliacoes
      total = novoTotal
    },
    programarFalha: (metodo, erro, opcoes) => {
      falhas.set(metodo, { erro, sempre: opcoes?.sempre ?? false })
    },
    segurar: () => {
      pendente = new Promise((resolver) => {
        liberar = resolver
      })
    },
    soltar: () => {
      liberar?.()
      pendente = undefined
    },
    resumoDaLoja: () => {
      chamadas.push({ metodo: 'resumoDaLoja' })
      return responder('resumoDaLoja', () => resumoDaLoja)
    },
    resumoDoProduto: (produtoId) => {
      chamadas.push({ metodo: 'resumoDoProduto', produtoId })
      return responder('resumoDoProduto', () => resumoDoProduto)
    },
    doProduto: (produtoId, pagina) => {
      chamadas.push({ metodo: 'doProduto', produtoId, pagina })
      return responder('doProduto', () => {
        const inicio = (pagina - 1) * AVALIACOES_POR_VEZ
        const itens = lista.slice(inicio, inicio + AVALIACOES_POR_VEZ)
        const resultado = Pagina.de({ pagina, porPagina: AVALIACOES_POR_VEZ, total, itens })
        if (!resultado.ok) throw new Error('página de prova inválida')
        return resultado.valor
      })
    },
  }
}
