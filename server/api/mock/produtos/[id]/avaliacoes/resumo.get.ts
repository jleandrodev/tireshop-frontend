// T-0707 · REQ-07-03, REQ-07-06: `GET /produtos/{id}/avaliacoes/resumo` — a nota do produto e os 6
// depoimentos do carrossel. O 3084 sai igual à fixture; os outros, do banco do mock
// (server/utils/mock-avaliacoes.ts). Produto inexistente: 404.
import {
  createError,
  defineEventHandler,
  getQuery,
  getRouterParam,
  setResponseHeader,
  setResponseStatus,
} from 'h3'
import { lerFixtureJson, simularRede } from '../../../../../utils/mock'
import {
  montarBanco,
  montarResumoDoProduto,
  type FatiaDoMock,
  type ProdutoComAvaliacao,
  type ResumoDoMock,
} from '../../../../../utils/mock-avaliacoes'
import { encontrarProduto } from '../../../../../utils/mock-catalogo'
import { problemaDeProdutoNaoEncontrado, type ResultadoDoProduto } from '../../[id].get'

export async function responderResumoDoProduto(opcoes: {
  query: Record<string, unknown>
  instancia: string
  id: string
  produtos: readonly ProdutoComAvaliacao[]
  resumoDo3084: ResumoDoMock
  listaDo3084: FatiaDoMock
}): Promise<ResultadoDoProduto> {
  const rede = await simularRede(opcoes.query, opcoes.instancia)
  if (rede.tipo !== 'pronto') return rede

  const produto = encontrarProduto(opcoes.produtos, opcoes.id)
  if (!produto) {
    return {
      tipo: 'falha',
      status: 404,
      corpo: problemaDeProdutoNaoEncontrado(opcoes.id, `/produtos/${opcoes.id}/avaliacoes/resumo`),
    }
  }
  if (produto.id === '3084') return { tipo: 'ok', corpo: opcoes.resumoDo3084 }

  const banco = montarBanco(opcoes.resumoDo3084, opcoes.listaDo3084)
  return { tipo: 'ok', corpo: montarResumoDoProduto(banco, produto) }
}

export default defineEventHandler(async (event) => {
  const resultado = await responderResumoDoProduto({
    query: getQuery(event),
    instancia: event.path,
    id: getRouterParam(event, 'id') ?? '',
    produtos: (await lerFixtureJson('_base/produtos')) as ProdutoComAvaliacao[],
    resumoDo3084: (await lerFixtureJson('produto-3084-avaliacoes-resumo')) as ResumoDoMock,
    listaDo3084: (await lerFixtureJson('produto-3084-avaliacoes')) as FatiaDoMock,
  })

  if (resultado.tipo === 'desligado') {
    throw createError({ statusCode: 404, statusMessage: 'Mock desligado' })
  }
  if (resultado.tipo === 'falha') {
    setResponseStatus(event, resultado.status)
    setResponseHeader(event, 'content-type', 'application/problem+json')
    return resultado.corpo
  }
  return resultado.corpo
})
