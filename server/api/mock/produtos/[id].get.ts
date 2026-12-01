// T-0413 · REQ-04-24: `GET /produtos/{id}` — `responderProduto` é a lógica pura (testada sem
// Nitro, mesmo padrão de `responderNewsletter`); o `defineEventHandler` só liga `getQuery`,
// `getRouterParam` e a base de produtos a ela. Código inexistente: 404 em problem+json.
import {
  createError,
  defineEventHandler,
  getQuery,
  getRouterParam,
  setResponseHeader,
  setResponseStatus,
} from 'h3'
import { lerFixtureJson, simularRede, type Problema } from '../../../utils/mock'
import { encontrarProduto } from '../../../utils/mock-catalogo'

export type ResultadoDoProduto =
  | { tipo: 'desligado' }
  | { tipo: 'falha'; status: number; corpo: Problema }
  | { tipo: 'ok'; corpo: unknown }

export function problemaDeProdutoNaoEncontrado(
  id: string,
  instancia: string,
): Problema & {
  detail: string
} {
  return {
    type: 'https://api.tireshop.com.br/erros/nao-encontrado',
    title: 'Produto não encontrado',
    status: 404,
    detail: `Não existe produto com o código ${id}.`,
    instance: instancia,
  }
}

export async function responderProduto(opcoes: {
  query: Record<string, unknown>
  instancia: string
  id: string
  produtos: readonly { readonly id: string }[]
}): Promise<ResultadoDoProduto> {
  const rede = await simularRede(opcoes.query, opcoes.instancia)
  if (rede.tipo !== 'pronto') return rede

  const produto = encontrarProduto(opcoes.produtos, opcoes.id)
  if (!produto) {
    return {
      tipo: 'falha',
      status: 404,
      corpo: problemaDeProdutoNaoEncontrado(opcoes.id, `/produtos/${opcoes.id}`),
    }
  }
  return { tipo: 'ok', corpo: produto }
}

export default defineEventHandler(async (event) => {
  const resultado = await responderProduto({
    query: getQuery(event),
    instancia: event.path,
    id: getRouterParam(event, 'id') ?? '',
    produtos: (await lerFixtureJson('_base/produtos')) as { id: string }[],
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
