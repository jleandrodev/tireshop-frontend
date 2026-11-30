// T-0506 · REQ-05-12, REQ-05-13: `GET /busca/medidas` — invólucro fino sobre `responderFixture`
// (server/utils/mock.ts), mesmo padrão de `navegacao.get.ts`: não tem lógica própria (a fixture
// já é a resposta inteira) — confirmada à mão contra `bin/pnpm dev`.
import { createError, defineEventHandler, getQuery, setResponseHeader, setResponseStatus } from 'h3'
import { lerFixtureJson, responderFixture } from '../../../utils/mock'

export default defineEventHandler(async (event) => {
  const resultado = await responderFixture({
    query: getQuery(event),
    instancia: event.path,
    lerFixture: () => lerFixtureJson('busca-medidas'),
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
