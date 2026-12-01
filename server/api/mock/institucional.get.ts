// T-1105 · REQ-11-13: `GET /institucional` — o conteúdo do Sobre nós
// (`mocks/fixtures/institucional.json`). Invólucro fino sobre `responderFixture` (mesmo padrão de
// `home.get.ts`).
import { createError, defineEventHandler, getQuery, setResponseHeader, setResponseStatus } from 'h3'
import { lerFixtureJson, responderFixture } from '../../utils/mock'

export function responderInstitucional(opcoes: {
  query: Record<string, unknown>
  instancia: string
}) {
  return responderFixture({ ...opcoes, lerFixture: () => lerFixtureJson('institucional') })
}

export default defineEventHandler(async (event) => {
  const resultado = await responderInstitucional({ query: getQuery(event), instancia: event.path })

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
