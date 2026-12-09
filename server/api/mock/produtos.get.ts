// T-0311 · REQ-03-05, REQ-03-06, REQ-03-09: `GET /produtos` — invólucro fino sobre
// `montarListaDeProdutos` (server/utils/mock-catalogo.ts), no mesmo padrão de `navegacao.get.ts`:
// a lógica (filtra, ordena, pagina, conta facetas) é testada direto, sem Nitro, em
// `mock-catalogo.spec.ts`, com as fixtures de verdade. Esta rota só liga `getQuery`/`simularRede`
// a ela — confirmada à mão contra `bin/pnpm dev` (categoria, aro, marca, ordem, página, vitrine).
import { createError, defineEventHandler, getQuery, setResponseHeader, setResponseStatus } from 'h3'
import { lerFixtureJson, simularRede, type ResultadoDeRede } from '../../utils/mock'
import {
  montarListaDeProdutos,
  type CategoriaBase,
  type FiltrosDeProdutos,
  type ProdutoBase,
} from '../../utils/mock-catalogo'

function comoLista(valor: unknown): readonly string[] | undefined {
  if (valor === undefined) return undefined
  return (Array.isArray(valor) ? valor : [valor]).map(String)
}

function comoTexto(valor: unknown): string | undefined {
  return typeof valor === 'string' ? valor : undefined
}

function comoNumero(valor: unknown): number | undefined {
  const n = Number(valor)
  return Number.isFinite(n) && n > 0 ? n : undefined
}

function filtrosDaQuery(query: Record<string, unknown>): FiltrosDeProdutos {
  return {
    categoria: comoTexto(query.categoria),
    vitrine: comoTexto(query.vitrine),
    aro: comoLista(query.aro),
    medida: comoLista(query.medida),
    marca: comoLista(query.marca),
    runflat: comoLista(query.runflat),
    terreno: comoLista(query.terreno),
    desenho: comoLista(query.desenho),
    preco: comoLista(query.preco),
    disponibilidade: comoLista(query.disponibilidade),
    ordem: comoTexto(query.ordem),
    pagina: comoNumero(query.pagina),
    porPagina: comoNumero(query.porPagina),
  }
}

export type ResultadoDaListaDeProdutos =
  | Exclude<ResultadoDeRede, { tipo: 'pronto' }>
  | { tipo: 'categoria_nao_encontrada' }
  | { tipo: 'ok'; corpo: unknown }

// T-1311: a lógica pura exportada, para o teste de contrato chamar a rota sem Nitro.
export async function responderProdutos(opcoes: {
  query: Record<string, unknown>
  instancia: string
  produtos: readonly ProdutoBase[]
  categorias: readonly CategoriaBase[]
}): Promise<ResultadoDaListaDeProdutos> {
  const rede = await simularRede(opcoes.query, opcoes.instancia)
  if (rede.tipo !== 'pronto') return rede

  const resultado = montarListaDeProdutos(
    opcoes.produtos,
    opcoes.categorias,
    filtrosDaQuery(opcoes.query),
  )
  return resultado.ok
    ? { tipo: 'ok', corpo: resultado.corpo }
    : { tipo: 'categoria_nao_encontrada' }
}

export default defineEventHandler(async (event) => {
  const [produtos, categorias] = await Promise.all([
    lerFixtureJson('_base/produtos') as Promise<ProdutoBase[]>,
    lerFixtureJson('_base/categorias') as Promise<CategoriaBase[]>,
  ])
  const resultado = await responderProdutos({
    query: getQuery(event),
    instancia: event.path,
    produtos,
    categorias,
  })

  if (resultado.tipo === 'desligado') {
    throw createError({ statusCode: 404, statusMessage: 'Mock desligado' })
  }

  if (resultado.tipo === 'falha') {
    setResponseStatus(event, resultado.status)
    setResponseHeader(event, 'content-type', 'application/problem+json')
    return resultado.corpo
  }

  if (resultado.tipo === 'categoria_nao_encontrada') {
    throw createError({ statusCode: 404, statusMessage: 'Categoria não encontrada' })
  }

  return resultado.corpo
})
