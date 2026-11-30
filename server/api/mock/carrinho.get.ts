// T-0606 · REQ-06-06: `GET /carrinho` — invólucro fino sobre `mock-carrinho.ts`: sem cookie de
// sessão, cria uma e a devolve num cookie `HttpOnly` novo; com cookie existente, só lê. Confirmada
// à mão contra `bin/pnpm dev`.
import {
  createError,
  defineEventHandler,
  getCookie,
  getQuery,
  setCookie,
  setResponseHeader,
  setResponseStatus,
} from 'h3'
import type { Problema } from '../../utils/mock'
import { lerFixtureJson, simularRede } from '../../utils/mock'
import {
  NOME_DO_COOKIE_DE_SESSAO,
  itensDaSessao,
  montarCarrinho,
  obterOuCriarSessao,
  type ProdutoDoMock,
} from '../../utils/mock-carrinho'

export type ResultadoObterCarrinho =
  | { readonly tipo: 'desligado' }
  | { readonly tipo: 'falha'; readonly status: number; readonly corpo: Problema }
  | { readonly tipo: 'ok'; readonly sessaoId: string; readonly corpo: unknown }

export async function responderObterCarrinho(opcoes: {
  query: Record<string, unknown>
  instancia: string
  sessaoId: string | undefined
  produtos: readonly ProdutoDoMock[]
}): Promise<ResultadoObterCarrinho> {
  const rede = await simularRede(opcoes.query, opcoes.instancia)
  if (rede.tipo !== 'pronto') return rede

  const sessao = obterOuCriarSessao(opcoes.sessaoId)
  const corpo = montarCarrinho(itensDaSessao(sessao.id), opcoes.produtos)
  return { tipo: 'ok', sessaoId: sessao.id, corpo }
}

export default defineEventHandler(async (event) => {
  const sessaoId = getCookie(event, NOME_DO_COOKIE_DE_SESSAO)
  const resultado = await responderObterCarrinho({
    query: getQuery(event),
    instancia: event.path,
    sessaoId,
    produtos: (await lerFixtureJson('_base/produtos')) as ProdutoDoMock[],
  })

  if (resultado.tipo === 'desligado') {
    throw createError({ statusCode: 404, statusMessage: 'Mock desligado' })
  }

  if (resultado.tipo === 'falha') {
    setResponseStatus(event, resultado.status)
    setResponseHeader(event, 'content-type', 'application/problem+json')
    return resultado.corpo
  }

  if (resultado.sessaoId !== sessaoId) {
    setCookie(event, NOME_DO_COOKIE_DE_SESSAO, resultado.sessaoId, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
    })
  }
  return resultado.corpo
})
