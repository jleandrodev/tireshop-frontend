// T-0414 · REQ-04-09: `POST /frete/simulacoes` — invólucro fino sobre `simularFreteDoMock`
// (server/utils/mock-frete.ts). Não guarda o CEP em lugar nenhum (RNF-08).
import {
  createError,
  defineEventHandler,
  getQuery,
  readBody,
  setResponseHeader,
  setResponseStatus,
} from 'h3'
import { lerFixtureJson, simularRede, type Problema } from '../../../utils/mock'
import {
  simularFreteDoMock,
  type PedidoDoFrete,
  type ProdutoDoFrete,
} from '../../../utils/mock-frete'

type ProblemaDeValidacao = Problema & {
  detail: string
  erros: ReadonlyArray<{ campo: string; mensagem: string }>
}

export type ResultadoDaSimulacao =
  | { tipo: 'desligado' }
  | { tipo: 'falha'; status: number; corpo: Problema }
  | { tipo: 'invalido'; corpo: ProblemaDeValidacao }
  | { tipo: 'ok'; corpo: unknown }

export async function responderSimulacao(opcoes: {
  query: Record<string, unknown>
  instancia: string
  corpo: unknown
  produtos: readonly ProdutoDoFrete[]
}): Promise<ResultadoDaSimulacao> {
  const rede = await simularRede(opcoes.query, opcoes.instancia)
  if (rede.tipo !== 'pronto') return rede

  const resultado = simularFreteDoMock((opcoes.corpo ?? {}) as PedidoDoFrete, opcoes.produtos)
  if (resultado.tipo === 'invalido') {
    return {
      tipo: 'invalido',
      corpo: {
        type: 'https://api.tireshop.com.br/erros/validacao',
        title: 'Dados inválidos',
        status: 422,
        detail: 'Confira os campos destacados.',
        erros: resultado.erros,
      },
    }
  }
  return { tipo: 'ok', corpo: resultado.corpo }
}

export default defineEventHandler(async (event) => {
  const resultado = await responderSimulacao({
    query: getQuery(event),
    instancia: event.path,
    corpo: await readBody(event),
    produtos: (await lerFixtureJson('_base/produtos')) as ProdutoDoFrete[],
  })

  if (resultado.tipo === 'desligado') {
    throw createError({ statusCode: 404, statusMessage: 'Mock desligado' })
  }
  if (resultado.tipo === 'falha' || resultado.tipo === 'invalido') {
    setResponseStatus(event, resultado.tipo === 'falha' ? resultado.status : 422)
    setResponseHeader(event, 'content-type', 'application/problem+json')
    return resultado.corpo
  }
  return resultado.corpo
})
