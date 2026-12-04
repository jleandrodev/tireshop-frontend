// T-1612: o invólucro comum das rotas `/blog/**` do mock — a regra de cada uma é uma função pura
// (`responder*`) na própria rota.
import { createError, setResponseHeader, setResponseStatus, type H3Event } from 'h3'
import { simularRede, type Problema } from './mock'

export type RespostaDoBlog =
  | { tipo: 'desligado' }
  | { tipo: 'falha'; status: number; corpo: Problema }
  | { tipo: 'invalido'; corpo: ProblemaDeValidacaoDoBlog }
  | { tipo: 'ok'; corpo: unknown }

export type ProblemaDeValidacaoDoBlog = Problema & {
  detail: string
  erros: ReadonlyArray<{ campo: string; mensagem: string }>
}

export type PedidoDoBlog = {
  readonly query: Record<string, unknown>
  readonly instancia: string
}

export function naoEncontradoNoBlog(instancia: string, title: string): RespostaDoBlog {
  return {
    tipo: 'falha',
    status: 404,
    corpo: {
      type: 'https://api.tireshop.com.br/erros/nao-encontrado',
      title,
      status: 404,
      instance: instancia,
    },
  }
}

/** Atraso e falha simulados, mock desligado, e o 404 quando `montar` não acha nada. */
export async function responderDoBlog(
  pedido: PedidoDoBlog,
  titulo: string,
  montar: () => unknown,
): Promise<RespostaDoBlog> {
  const rede = await simularRede(pedido.query, pedido.instancia)
  if (rede.tipo !== 'pronto') return rede
  const corpo = await montar()
  if (corpo === undefined) return naoEncontradoNoBlog(pedido.instancia, titulo)
  return { tipo: 'ok', corpo }
}

export function entregarDoBlog(event: H3Event, resposta: RespostaDoBlog, status = 200): unknown {
  if (resposta.tipo === 'desligado') {
    throw createError({ statusCode: 404, statusMessage: 'Mock desligado' })
  }
  if (resposta.tipo === 'ok') {
    setResponseStatus(event, status)
    return resposta.corpo
  }
  setResponseStatus(event, resposta.tipo === 'falha' ? resposta.status : 422)
  setResponseHeader(event, 'content-type', 'application/problem+json')
  return resposta.corpo
}
