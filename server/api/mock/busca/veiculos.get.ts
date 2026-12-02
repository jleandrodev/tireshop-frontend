// T-0506 · REQ-05-12, REQ-05-13: `GET /busca/veiculos` — invólucro fino sobre `responderFixture`
// (server/utils/mock.ts) e `montarOpcoesDeVeiculo` (server/utils/mock-busca.ts, já testada
// diretamente contra a fixture real). A lógica em cascata (fabricante → modelo → versões) fica
// toda em `mock-busca.ts`; esta rota só liga `getQuery` a ela — confirmada à mão contra
// `bin/pnpm dev`.
import { createError, defineEventHandler, getQuery, setResponseHeader, setResponseStatus } from 'h3'
import { lerFixtureJson, responderFixture } from '../../../utils/mock'
import { montarOpcoesDeVeiculo, type VeiculoBase } from '../../../utils/mock-busca'

// T-1311: a lógica pura exportada, para o teste de contrato chamar a rota sem Nitro.
export function responderVeiculos(opcoes: { query: Record<string, unknown>; instancia: string }) {
  const { query } = opcoes
  return responderFixture({
    ...opcoes,
    lerFixture: async () => {
      const base = (await lerFixtureJson('busca-veiculos')) as VeiculoBase
      return montarOpcoesDeVeiculo(base, {
        fabricante: query.fabricante as string | undefined,
        modelo: query.modelo as string | undefined,
      })
    },
  })
}

export default defineEventHandler(async (event) => {
  const resultado = await responderVeiculos({ query: getQuery(event), instancia: event.path })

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
