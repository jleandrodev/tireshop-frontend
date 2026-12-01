// T-0905 · REQ-09-16, REQ-09-17: `GET /home` — os blocos editoriais da Home
// (`mocks/fixtures/home.json`). Nada de produto, loja ou avaliação aqui: cada bloco de outro
// contexto tem o próprio endpoint. Invólucro fino sobre `responderFixture` (mesmo padrão de
// `navegacao.get.ts` e `lojas.get.ts`).
import { createError, defineEventHandler, getQuery, setResponseHeader, setResponseStatus } from 'h3'
import { lerFixtureJson, responderFixture } from '../../utils/mock'

export function responderHome(opcoes: { query: Record<string, unknown>; instancia: string }) {
  return responderFixture({ ...opcoes, lerFixture: () => lerFixtureJson('home') })
}

export default defineEventHandler(async (event) => {
  const resultado = await responderHome({ query: getQuery(event), instancia: event.path })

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
