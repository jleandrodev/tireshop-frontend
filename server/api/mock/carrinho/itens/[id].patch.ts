// T-0606 · REQ-06-06: `PATCH /carrinho/itens/{id}` — invólucro fino sobre `mock-carrinho.ts`.
// Item que não está no carrinho dá 404; quantidade fora de 1 a 8 dá 422. Confirmada à mão contra
// `bin/pnpm dev`.
import {
  createError,
  defineEventHandler,
  getCookie,
  getQuery,
  getRouterParam,
  readBody,
  setCookie,
  setResponseHeader,
  setResponseStatus,
} from 'h3'
import type { Problema } from '../../../../utils/mock'
import { lerFixtureJson, simularRede } from '../../../../utils/mock'
import {
  NOME_DO_COOKIE_DE_SESSAO,
  alterarQuantidade,
  montarCarrinho,
  obterOuCriarSessao,
  problemaDeValidacao,
  problemaNaoEncontrado,
  type ProblemaDeValidacao,
  type ProdutoDoMock,
} from '../../../../utils/mock-carrinho'

export type ResultadoAlterarItem =
  | { readonly tipo: 'desligado' }
  | { readonly tipo: 'falha'; readonly status: number; readonly corpo: Problema }
  | { readonly tipo: 'nao_encontrado'; readonly corpo: Problema }
  | { readonly tipo: 'invalido'; readonly corpo: ProblemaDeValidacao }
  | { readonly tipo: 'ok'; readonly sessaoId: string; readonly corpo: unknown }

export async function responderAlterarItem(opcoes: {
  query: Record<string, unknown>
  instancia: string
  sessaoId: string | undefined
  produtoId: string
  corpo: unknown
  produtos: readonly ProdutoDoMock[]
}): Promise<ResultadoAlterarItem> {
  const rede = await simularRede(opcoes.query, opcoes.instancia)
  if (rede.tipo !== 'pronto') return rede

  const quantidade = Number((opcoes.corpo as { quantidade?: unknown } | null)?.quantidade)
  const sessao = obterOuCriarSessao(opcoes.sessaoId)
  const resultado = alterarQuantidade(sessao.id, opcoes.produtoId, quantidade)

  if (resultado.tipo === 'item_nao_encontrado') {
    return {
      tipo: 'nao_encontrado',
      corpo: problemaNaoEncontrado(
        'Item não encontrado',
        `O carrinho não tem o produto ${opcoes.produtoId}.`,
        opcoes.instancia,
      ),
    }
  }
  if (resultado.tipo === 'invalido') {
    return { tipo: 'invalido', corpo: problemaDeValidacao(resultado.campo, resultado.mensagem) }
  }

  return {
    tipo: 'ok',
    sessaoId: sessao.id,
    corpo: montarCarrinho(resultado.itens, opcoes.produtos),
  }
}

export default defineEventHandler(async (event) => {
  const sessaoId = getCookie(event, NOME_DO_COOKIE_DE_SESSAO)
  const resultado = await responderAlterarItem({
    query: getQuery(event),
    instancia: event.path,
    sessaoId,
    produtoId: getRouterParam(event, 'id') ?? '',
    corpo: await readBody(event),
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

  if (resultado.tipo === 'nao_encontrado') {
    setResponseStatus(event, 404)
    setResponseHeader(event, 'content-type', 'application/problem+json')
    return resultado.corpo
  }

  if (resultado.tipo === 'invalido') {
    setResponseStatus(event, 422)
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
