// T-0415 · REQ-04-21 (RNF-08): `POST /produtos/{id}/avise-me` — não guarda o e-mail em lugar
// nenhum e não revela se ele já pediu antes (o mesmo e-mail duas vezes dá 201 nas duas).
import {
  createError,
  defineEventHandler,
  getQuery,
  getRouterParam,
  readBody,
  setResponseHeader,
  setResponseStatus,
} from 'h3'
import { lerFixtureJson, simularRede, type Problema } from '../../../../utils/mock'
import { encontrarProduto } from '../../../../utils/mock-catalogo'
import { problemaDeProdutoNaoEncontrado } from '../[id].get'

type ProblemaDeValidacao = Problema & {
  detail: string
  erros: ReadonlyArray<{ campo: string; mensagem: string }>
}

export type ResultadoDoAviso =
  | { tipo: 'desligado' }
  | { tipo: 'falha'; status: number; corpo: Problema }
  | { tipo: 'invalido'; corpo: ProblemaDeValidacao }
  | { tipo: 'ok'; corpo: { mensagem: string } }

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function responderAviso(opcoes: {
  query: Record<string, unknown>
  instancia: string
  id: string
  corpo: unknown
  produtos: readonly { readonly id: string }[]
}): Promise<ResultadoDoAviso> {
  const rede = await simularRede(opcoes.query, opcoes.instancia)
  if (rede.tipo !== 'pronto') return rede

  if (!encontrarProduto(opcoes.produtos, opcoes.id)) {
    return {
      tipo: 'falha',
      status: 404,
      corpo: problemaDeProdutoNaoEncontrado(opcoes.id, `/produtos/${opcoes.id}/avise-me`),
    }
  }

  const email = (opcoes.corpo as { email?: unknown } | undefined)?.email
  if (typeof email !== 'string' || !EMAIL_VALIDO.test(email)) {
    return {
      tipo: 'invalido',
      corpo: {
        type: 'https://api.tireshop.com.br/erros/validacao',
        title: 'Dados inválidos',
        status: 422,
        detail: 'Confira os campos destacados.',
        erros: [{ campo: 'email', mensagem: 'Digite um e-mail válido, como nome@exemplo.com.br.' }],
      },
    }
  }

  return {
    tipo: 'ok',
    corpo: { mensagem: `Pronto: avisamos ${email} assim que o pneu voltar ao estoque.` },
  }
}

export default defineEventHandler(async (event) => {
  const resultado = await responderAviso({
    query: getQuery(event),
    instancia: event.path,
    id: getRouterParam(event, 'id') ?? '',
    corpo: await readBody(event),
    produtos: (await lerFixtureJson('_base/produtos')) as { id: string }[],
  })

  if (resultado.tipo === 'desligado') {
    throw createError({ statusCode: 404, statusMessage: 'Mock desligado' })
  }
  if (resultado.tipo === 'falha' || resultado.tipo === 'invalido') {
    setResponseStatus(event, resultado.tipo === 'falha' ? resultado.status : 422)
    setResponseHeader(event, 'content-type', 'application/problem+json')
    return resultado.corpo
  }
  setResponseStatus(event, 201)
  return resultado.corpo
})
