// T-0707 · REQ-07-02: `GET /avaliacoes/resumo` — a nota geral da loja e os depoimentos da faixa,
// servidos de `avaliacoes-resumo.json` como estão. `?_falha` e `?_atraso` valem como em toda rota.
import { createError, defineEventHandler, getQuery, setResponseHeader, setResponseStatus } from 'h3'
import { lerFixtureJson, responderFixture, type ResultadoMock } from '../../../utils/mock'

export function responderResumoDaLoja(opcoes: {
  query: Record<string, unknown>
  instancia: string
  lerFixture?: () => Promise<unknown>
}): Promise<ResultadoMock> {
  return responderFixture({
    query: opcoes.query,
    instancia: opcoes.instancia,
    lerFixture: opcoes.lerFixture ?? (() => lerFixtureJson('avaliacoes-resumo')),
  })
}

export default defineEventHandler(async (event) => {
  const resultado = await responderResumoDaLoja({ query: getQuery(event), instancia: event.path })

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
