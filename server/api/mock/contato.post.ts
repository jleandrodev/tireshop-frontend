// T-1447 · REQ-14-16: rota do mock para `POST /contato` (PROPOSTA). Não grava nem registra a
// mensagem: valida pelo mesmo schema do contrato e confirma.
import {
  createError,
  defineEventHandler,
  getQuery,
  readBody,
  setResponseHeader,
  setResponseStatus,
} from 'h3'
import { MensagemDeContatoSchema } from '../../../layers/relacionamento/adapters/http/contato.schema'
import type { Problema } from '../../utils/mock'
import { simularRede } from '../../utils/mock'

type ProblemaDeValidacao = {
  type: string
  title: string
  status: 422
  detail: string
  erros: ReadonlyArray<{ campo: string; mensagem: string }>
}

export type ResultadoDoContato =
  | { tipo: 'desligado' }
  | { tipo: 'falha'; status: number; corpo: Problema }
  | { tipo: 'invalido'; corpo: ProblemaDeValidacao }
  | { tipo: 'ok'; corpo: { mensagem: string } }

export async function responderContato(opcoes: {
  query: Record<string, unknown>
  instancia: string
  corpo: unknown
}): Promise<ResultadoDoContato> {
  const rede = await simularRede(opcoes.query, opcoes.instancia)
  if (rede.tipo !== 'pronto') return rede

  const lido = MensagemDeContatoSchema.safeParse(opcoes.corpo)
  if (!lido.success) {
    return {
      tipo: 'invalido',
      corpo: {
        type: 'https://api.tireshop.com.br/erros/validacao',
        title: 'Dados inválidos',
        status: 422,
        detail: 'Confira os campos destacados.',
        erros: lido.error.issues.map((problema) => ({
          campo: String(problema.path[0] ?? 'mensagem'),
          mensagem: 'Confira este campo.',
        })),
      },
    }
  }

  return {
    tipo: 'ok',
    corpo: { mensagem: 'Recebemos a sua mensagem. A resposta vai para o e-mail informado.' },
  }
}

export default defineEventHandler(async (event) => {
  const resultado = await responderContato({
    query: getQuery(event),
    instancia: event.path,
    corpo: await readBody(event),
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
