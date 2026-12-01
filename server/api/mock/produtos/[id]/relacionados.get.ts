// T-0413 · REQ-04-17: `GET /produtos/{id}/relacionados` — invólucro fino sobre
// `montarRelacionados` (server/utils/mock-catalogo.ts). `?_falha` e `?_atraso` valem aqui como em
// toda rota do mock; produto inexistente é 404.
import {
  createError,
  defineEventHandler,
  getQuery,
  getRouterParam,
  setResponseHeader,
  setResponseStatus,
} from 'h3'
import { lerFixtureJson, simularRede } from '../../../../utils/mock'
import { montarRelacionados, type ProdutoBase } from '../../../../utils/mock-catalogo'
import { problemaDeProdutoNaoEncontrado, type ResultadoDoProduto } from '../[id].get'

export async function responderRelacionados(opcoes: {
  query: Record<string, unknown>
  instancia: string
  id: string
  produtos: readonly ProdutoBase[]
}): Promise<ResultadoDoProduto> {
  const rede = await simularRede(opcoes.query, opcoes.instancia)
  if (rede.tipo !== 'pronto') return rede

  const itens = montarRelacionados(opcoes.produtos, opcoes.id)
  if (!itens) {
    return {
      tipo: 'falha',
      status: 404,
      corpo: problemaDeProdutoNaoEncontrado(opcoes.id, `/produtos/${opcoes.id}/relacionados`),
    }
  }
  return { tipo: 'ok', corpo: { itens } }
}

export default defineEventHandler(async (event) => {
  const resultado = await responderRelacionados({
    query: getQuery(event),
    instancia: event.path,
    id: getRouterParam(event, 'id') ?? '',
    produtos: (await lerFixtureJson('_base/produtos')) as ProdutoBase[],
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
