// T-1007 · REQ-10-10, REQ-10-13: `GET /politicas` — os itens do menu lateral, derivados de
// `mocks/fixtures/_base/politicas.json` (uma fonte só: a lista e as páginas saem do mesmo
// arquivo). `responderPoliticas` e `responderPolitica` são a lógica pura (testada sem Nitro,
// mesmo padrão de `responderLoja`); os `defineEventHandler` só ligam `getQuery`/`getRouterParam`.
import { createError, defineEventHandler, getQuery, setResponseHeader, setResponseStatus } from 'h3'
import { lerFixtureJson, simularRede, type ResultadoMock } from '../../utils/mock'

export type PoliticaBase = {
  readonly slug: string
  readonly rotuloMenu: string
  readonly icone: string
  readonly [campo: string]: unknown
}

export function lerPoliticasBase(): Promise<readonly PoliticaBase[]> {
  return lerFixtureJson('_base/politicas') as Promise<readonly PoliticaBase[]>
}

export async function responderPoliticas(opcoes: {
  query: Record<string, unknown>
  instancia: string
  politicas: readonly PoliticaBase[]
}): Promise<ResultadoMock> {
  const rede = await simularRede(opcoes.query, opcoes.instancia)
  if (rede.tipo !== 'pronto') return rede

  return {
    tipo: 'ok',
    corpo: {
      itens: opcoes.politicas.map(({ slug, rotuloMenu, icone }) => ({ slug, rotuloMenu, icone })),
    },
  }
}

export async function responderPolitica(opcoes: {
  query: Record<string, unknown>
  instancia: string
  slug: string
  politicas: readonly PoliticaBase[]
}): Promise<ResultadoMock> {
  const rede = await simularRede(opcoes.query, opcoes.instancia)
  if (rede.tipo !== 'pronto') return rede

  const politica = opcoes.politicas.find((item) => item.slug === opcoes.slug)
  if (!politica) {
    return {
      tipo: 'falha',
      status: 404,
      corpo: {
        type: 'https://api.tireshop.com.br/erros/nao-encontrado',
        title: 'Página não encontrada',
        status: 404,
        instance: `/politicas/${opcoes.slug}`,
      },
    }
  }
  return { tipo: 'ok', corpo: politica }
}

export default defineEventHandler(async (event) => {
  const resultado = await responderPoliticas({
    query: getQuery(event),
    instancia: event.path,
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
