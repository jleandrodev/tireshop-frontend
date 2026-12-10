// T-2106 · REQ-21-04: `GET /paginas/{slug}` — a landing page em blocos (proposta P5 ao backend).
// Cada slug conhecido aponta para uma fixture `pagina-<slug>.json`; o resto responde 404 em
// problem+json. A lista fechada impede que o slug vire caminho de arquivo. `responderPagina` é a
// lógica pura (testada sem Nitro), no mesmo padrão de `responderPolitica`.
import {
  createError,
  defineEventHandler,
  getQuery,
  getRouterParam,
  setResponseHeader,
  setResponseStatus,
} from 'h3'
import { lerFixtureJson, simularRede, type ResultadoMock } from '../../../utils/mock'

/** Os slugs que o mock conhece e a fixture de cada um. */
export const PAGINAS_DO_MOCK: Readonly<Record<string, string>> = {
  modelo: 'pagina-modelo',
}

export async function responderPagina(opcoes: {
  query: Record<string, unknown>
  instancia: string
  slug: string
}): Promise<ResultadoMock> {
  const rede = await simularRede(opcoes.query, opcoes.instancia)
  if (rede.tipo !== 'pronto') return rede

  const fixture = Object.hasOwn(PAGINAS_DO_MOCK, opcoes.slug)
    ? PAGINAS_DO_MOCK[opcoes.slug]
    : undefined
  if (!fixture) {
    return {
      tipo: 'falha',
      status: 404,
      corpo: {
        type: 'https://api.tireshop.com.br/erros/nao-encontrado',
        title: 'Página não encontrada',
        status: 404,
        instance: `/paginas/${opcoes.slug}`,
      },
    }
  }
  return { tipo: 'ok', corpo: await lerFixtureJson(fixture) }
}

export default defineEventHandler(async (event) => {
  const resultado = await responderPagina({
    query: getQuery(event),
    instancia: event.path,
    slug: getRouterParam(event, 'slug') ?? '',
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
