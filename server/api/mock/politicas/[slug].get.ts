// T-1007 · REQ-10-10, REQ-10-13: `GET /politicas/{slug}` — uma das 8 políticas de
// `_base/politicas.json`; slug inexistente responde 404 em problem+json. A lógica é
// `responderPolitica` (../politicas.get.ts), testada sem Nitro.
import {
  createError,
  defineEventHandler,
  getQuery,
  getRouterParam,
  setResponseHeader,
  setResponseStatus,
} from 'h3'
import { lerPoliticasBase, responderPolitica } from '../politicas.get'

export default defineEventHandler(async (event) => {
  const resultado = await responderPolitica({
    query: getQuery(event),
    instancia: event.path,
    slug: getRouterParam(event, 'slug') ?? '',
    politicas: await lerPoliticasBase(),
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
