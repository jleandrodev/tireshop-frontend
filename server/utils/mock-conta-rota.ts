// T-1439 (ADR 0003, ADR 0015): o que as rotas `/conta/**` do mock têm em comum — a simulação de
// rede, a exigência de sessão, as respostas de erro e o cookie. A lógica de cada rota é uma função
// pura (`responder*`), testada sem Nitro; `rotaDaConta` é o invólucro.
import {
  createError,
  defineEventHandler,
  deleteCookie,
  getCookie,
  getQuery,
  getRouterParam,
  readBody,
  setCookie,
  setResponseHeader,
  setResponseStatus,
  type H3Event,
} from 'h3'
import { lerFixtureJson, simularRede, type Problema } from './mock'
import {
  NOME_DO_COOKIE_DA_CONTA,
  contaDaSessao,
  type BaseDaConta,
  type DadosDaConta,
  type ErroDeCampo,
} from './mock-conta'

export type PedidoDaRota = {
  readonly query: Record<string, unknown>
  readonly instancia: string
  readonly sessaoId: string | undefined
  readonly base: BaseDaConta
  readonly corpo?: unknown
  readonly parametro?: string
}

export type RespostaDaRota =
  | { readonly tipo: 'desligado' }
  | {
      readonly tipo: 'falha' | 'nao_autorizado' | 'nao_encontrado' | 'invalido'
      readonly status: number
      readonly corpo: Problema & { detail?: string; erros?: readonly ErroDeCampo[] }
    }
  | {
      readonly tipo: 'ok'
      readonly status?: number
      readonly corpo: unknown
      /** texto: grava o cookie da sessão; `null`: apaga. */
      readonly sessao?: string | null
    }

const ERRO = 'https://api.tireshop.com.br/erros'

export function naoAutenticado(
  instancia: string,
  titulo = 'Entre na sua conta para continuar.',
): RespostaDaRota {
  return {
    tipo: 'nao_autorizado',
    status: 401,
    corpo: { type: `${ERRO}/nao-autenticado`, title: titulo, status: 401, instance: instancia },
  }
}

export function naoEncontrado(instancia: string, titulo: string): RespostaDaRota {
  return {
    tipo: 'nao_encontrado',
    status: 404,
    corpo: { type: `${ERRO}/nao-encontrado`, title: titulo, status: 404, instance: instancia },
  }
}

export function recusado(erros: readonly ErroDeCampo[]): RespostaDaRota {
  return {
    tipo: 'invalido',
    status: 422,
    corpo: {
      type: `${ERRO}/validacao`,
      title: 'Dados inválidos',
      status: 422,
      detail: 'Confira os campos destacados.',
      erros,
    },
  }
}

export async function comRede(
  pedido: PedidoDaRota,
  seguir: () => RespostaDaRota,
): Promise<RespostaDaRota> {
  const rede = await simularRede(pedido.query, pedido.instancia)
  if (rede.tipo === 'desligado') return rede
  if (rede.tipo === 'falha') return rede
  return seguir()
}

export function comConta(
  pedido: PedidoDaRota,
  seguir: (conta: DadosDaConta) => RespostaDaRota,
): Promise<RespostaDaRota> {
  return comRede(pedido, () => {
    const conta = contaDaSessao(pedido.sessaoId)
    return conta ? seguir(conta) : naoAutenticado(pedido.instancia)
  })
}

async function lerPedido(event: H3Event, parametro?: string): Promise<PedidoDaRota> {
  const comCorpo = event.method === 'POST' || event.method === 'PUT'
  return {
    query: getQuery(event),
    instancia: event.path,
    sessaoId: getCookie(event, NOME_DO_COOKIE_DA_CONTA),
    base: (await lerFixtureJson('_base/conta')) as BaseDaConta,
    corpo: comCorpo ? await readBody(event) : undefined,
    parametro: parametro ? getRouterParam(event, parametro) : undefined,
  }
}

export function rotaDaConta(
  responder: (pedido: PedidoDaRota) => Promise<RespostaDaRota>,
  parametro?: string,
) {
  return defineEventHandler(async (event) => {
    const resposta = await responder(await lerPedido(event, parametro))
    if (resposta.tipo === 'desligado') {
      throw createError({ statusCode: 404, statusMessage: 'Mock desligado' })
    }
    // Resposta com dado de pessoa: nunca em cache compartilhado.
    setResponseHeader(event, 'cache-control', 'private, no-store')
    if (resposta.tipo !== 'ok') {
      setResponseStatus(event, resposta.status)
      setResponseHeader(event, 'content-type', 'application/problem+json')
      return resposta.corpo
    }
    // Sem `Secure` porque o mock roda em http://localhost; a API real marca (ADR 0015).
    if (resposta.sessao) {
      setCookie(event, NOME_DO_COOKIE_DA_CONTA, resposta.sessao, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
      })
    } else if (resposta.sessao === null) {
      deleteCookie(event, NOME_DO_COOKIE_DA_CONTA, { path: '/' })
    }
    if (resposta.status) setResponseStatus(event, resposta.status)
    return resposta.corpo
  })
}
