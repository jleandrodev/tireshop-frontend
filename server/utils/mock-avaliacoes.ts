// T-0707 · REQ-07-04, REQ-07-05, REQ-07-06: lógica pura (sem Nitro) das três rotas de avaliações.
// Não há banco de depoimentos em `_base/` (Pendência do módulo 07): as 11 avaliações das fixtures
// do 3084 (6 destaques + 5 da lista) são o banco, repetido em ordem fixa — a avaliação na posição
// `i` (0 = a mais recente) de qualquer produto é `banco[i % 11]` com o id `{produto}-{i + 1}`. Para
// o 3084 isso reproduz as fixtures como estão; para os outros, o total é o `avaliacao.total` do
// produto. Nada aleatório.
import type { Problema } from './mock'

export const LIMITE_MAXIMO = 50
export const LIMITE_PADRAO = 5

export type AvaliacaoDoMock = {
  readonly id: string
  readonly autor: string
  readonly iniciais: string
  readonly cidade: string | null
  readonly data: string
  readonly nota: number
  readonly texto: string
}

export type ResumoDoMock = {
  readonly nota: number
  readonly total: number
  readonly destaques: readonly AvaliacaoDoMock[]
  readonly ilustrativo: boolean
}

export type FatiaDoMock = {
  readonly itens: readonly AvaliacaoDoMock[]
  readonly deslocamento: number
  readonly limite: number
  readonly total: number
  readonly ilustrativo: boolean
}

export type ProdutoComAvaliacao = {
  readonly id: string
  readonly avaliacao: { readonly nota: number; readonly total: number } | null
}

export type ProblemaDeValidacaoDoMock = Problema & {
  readonly detail: string
  readonly erros: ReadonlyArray<{ readonly campo: string; readonly mensagem: string }>
}

const DESTAQUES_NO_CARROSSEL = 6

/** O banco de depoimentos: os destaques e a lista das fixtures do 3084, nessa ordem. */
export function montarBanco(
  resumoDo3084: ResumoDoMock,
  listaDo3084: FatiaDoMock,
): readonly AvaliacaoDoMock[] {
  return [...resumoDo3084.destaques, ...listaDo3084.itens]
}

export function avaliacaoNaPosicao(
  banco: readonly AvaliacaoDoMock[],
  produtoId: string,
  posicao: number,
): AvaliacaoDoMock {
  return { ...banco[posicao % banco.length]!, id: `${produtoId}-${posicao + 1}` }
}

export function montarResumoDoProduto(
  banco: readonly AvaliacaoDoMock[],
  produto: ProdutoComAvaliacao,
): ResumoDoMock {
  const total = produto.avaliacao?.total ?? 0
  const quantos = Math.min(DESTAQUES_NO_CARROSSEL, total)
  return {
    // O contrato exige `nota` mesmo sem avaliação; a tela ignora a nota quando `total` é 0.
    nota: produto.avaliacao?.nota ?? 5,
    total,
    destaques: Array.from({ length: quantos }, (_, i) => avaliacaoNaPosicao(banco, produto.id, i)),
    ilustrativo: true,
  }
}

export function montarFatia(
  banco: readonly AvaliacaoDoMock[],
  produto: ProdutoComAvaliacao,
  deslocamento: number,
  limite: number,
): FatiaDoMock {
  const total = produto.avaliacao?.total ?? 0
  const fim = Math.min(total, deslocamento + limite)
  const itens: AvaliacaoDoMock[] = []
  for (let posicao = deslocamento; posicao < fim; posicao++) {
    itens.push(avaliacaoNaPosicao(banco, produto.id, posicao))
  }
  return { itens, deslocamento, limite, total, ilustrativo: true }
}

function inteiro(valor: unknown, padrao: number): number | undefined {
  if (valor === undefined || valor === '') return padrao
  const n = Number(valor)
  return Number.isInteger(n) ? n : undefined
}

/** `deslocamento` (≥ 0, padrão 0) e `limite` (1 a 50, padrão 5), como no openapi.yaml. */
export function lerConsultaDaFatia(
  query: Record<string, unknown>,
): { deslocamento: number; limite: number } | ProblemaDeValidacaoDoMock {
  const deslocamento = inteiro(query.deslocamento, 0)
  const limite = inteiro(query.limite, LIMITE_PADRAO)
  const erros: Array<{ campo: string; mensagem: string }> = []
  if (deslocamento === undefined || deslocamento < 0) {
    erros.push({ campo: 'deslocamento', mensagem: 'O deslocamento é um inteiro a partir de 0.' })
  }
  if (limite === undefined || limite < 1 || limite > LIMITE_MAXIMO) {
    erros.push({ campo: 'limite', mensagem: `O limite vai de 1 a ${LIMITE_MAXIMO}.` })
  }
  if (erros.length > 0 || deslocamento === undefined || limite === undefined) {
    return {
      type: 'https://api.tireshop.com.br/erros/validacao',
      title: 'Dados inválidos',
      status: 422,
      detail: 'Confira os campos destacados.',
      erros,
    }
  }
  return { deslocamento, limite }
}
