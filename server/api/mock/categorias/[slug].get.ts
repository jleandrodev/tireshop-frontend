// T-0311 · REQ-03-01, REQ-03-16: `GET /categorias/{slug}` — invólucro fino sobre
// `encontrarCategoria` (server/utils/mock-catalogo.ts): lê `mocks/fixtures/_base/categorias.json`
// (os itens já são o DTO completo, igual a `docs/api/examples/categoria-*.json`) e devolve 404
// para slug desconhecido. Confirmada à mão contra `bin/pnpm dev`.
import {
  createError,
  defineEventHandler,
  getQuery,
  getRouterParam,
  setResponseHeader,
  setResponseStatus,
} from 'h3'
import { lerFixtureJson, simularRede } from '../../../utils/mock'
import { encontrarCategoria, type CategoriaBase } from '../../../utils/mock-catalogo'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const rede = await simularRede(query, event.path)

  if (rede.tipo === 'desligado') {
    throw createError({ statusCode: 404, statusMessage: 'Mock desligado' })
  }

  if (rede.tipo === 'falha') {
    setResponseStatus(event, rede.status)
    setResponseHeader(event, 'content-type', 'application/problem+json')
    return rede.corpo
  }

  const slug = getRouterParam(event, 'slug') ?? ''
  const categorias = (await lerFixtureJson('_base/categorias')) as CategoriaBase[]
  const categoria = encontrarCategoria(categorias, slug)

  if (!categoria) {
    throw createError({ statusCode: 404, statusMessage: 'Categoria não encontrada' })
  }

  return categoria
})
