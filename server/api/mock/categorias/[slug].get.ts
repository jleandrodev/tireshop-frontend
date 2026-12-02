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
import { lerFixtureJson, simularRede, type ResultadoDeRede } from '../../../utils/mock'
import { encontrarCategoria, type CategoriaBase } from '../../../utils/mock-catalogo'

export type ResultadoDaCategoria =
  | Exclude<ResultadoDeRede, { tipo: 'pronto' }>
  | { tipo: 'nao_encontrada' }
  | { tipo: 'ok'; corpo: CategoriaBase }

// T-1311: a lógica pura exportada, para o teste de contrato chamar a rota sem Nitro.
export async function responderCategoria(opcoes: {
  query: Record<string, unknown>
  instancia: string
  slug: string
  categorias: readonly CategoriaBase[]
}): Promise<ResultadoDaCategoria> {
  const rede = await simularRede(opcoes.query, opcoes.instancia)
  if (rede.tipo !== 'pronto') return rede

  const categoria = encontrarCategoria(opcoes.categorias, opcoes.slug)
  return categoria ? { tipo: 'ok', corpo: categoria } : { tipo: 'nao_encontrada' }
}

export default defineEventHandler(async (event) => {
  const resultado = await responderCategoria({
    query: getQuery(event),
    instancia: event.path,
    slug: getRouterParam(event, 'slug') ?? '',
    categorias: (await lerFixtureJson('_base/categorias')) as CategoriaBase[],
  })

  if (resultado.tipo === 'desligado') {
    throw createError({ statusCode: 404, statusMessage: 'Mock desligado' })
  }

  if (resultado.tipo === 'falha') {
    setResponseStatus(event, resultado.status)
    setResponseHeader(event, 'content-type', 'application/problem+json')
    return resultado.corpo
  }

  if (resultado.tipo === 'nao_encontrada') {
    throw createError({ statusCode: 404, statusMessage: 'Categoria não encontrada' })
  }

  return resultado.corpo
})
