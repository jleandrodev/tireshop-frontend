// T-1211 · REQ-12-25: `GET /lojas` — o hub, com as 5 lojas na ordem de exibição
// (`mocks/fixtures/lojas.json`). A loja de demonstração `curitiba-sem-banners` não entra no hub.
// Invólucro fino sobre `responderFixture` (mesmo padrão de `navegacao.get.ts`).
import { createError, defineEventHandler, getQuery, setResponseHeader, setResponseStatus } from 'h3'
import { lerFixtureJson, responderFixture } from '../../utils/mock'

export function responderHubDeLojas(opcoes: { query: Record<string, unknown>; instancia: string }) {
  return responderFixture({ ...opcoes, lerFixture: () => lerFixtureJson('lojas') })
}

export default defineEventHandler(async (event) => {
  const resultado = await responderHubDeLojas({ query: getQuery(event), instancia: event.path })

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
