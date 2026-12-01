// T-0707 · REQ-07-04, REQ-07-05: `GET /produtos/{id}/avaliacoes?deslocamento&limite` — a lista
// "Todas as avaliações", em fatias. `deslocamento=6&limite=5` do 3084 é `produto-3084-avaliacoes.json`
// como está; o resto sai do banco do mock (server/utils/mock-avaliacoes.ts). `limite` acima de 50
// ou fora de inteiro: 422. Produto inexistente: 404.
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
  lerConsultaDaFatia,
  montarBanco,
  montarFatia,
  type FatiaDoMock,
  type ProdutoComAvaliacao,
  type ResumoDoMock,
} from '../../../../../utils/mock-avaliacoes'
import { encontrarProduto } from '../../../../../utils/mock-catalogo'
import { problemaDeProdutoNaoEncontrado, type ResultadoDoProduto } from '../../[id].get'

export async function responderAvaliacoesDoProduto(opcoes: {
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
      corpo: problemaDeProdutoNaoEncontrado(opcoes.id, `/produtos/${opcoes.id}/avaliacoes`),
    }
  }

  const consulta = lerConsultaDaFatia(opcoes.query)
  if ('status' in consulta) return { tipo: 'falha', status: 422, corpo: consulta }

  const banco = montarBanco(opcoes.resumoDo3084, opcoes.listaDo3084)
  return {
    tipo: 'ok',
    corpo: montarFatia(banco, produto, consulta.deslocamento, consulta.limite),
  }
}

export default defineEventHandler(async (event) => {
  const resultado = await responderAvaliacoesDoProduto({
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
