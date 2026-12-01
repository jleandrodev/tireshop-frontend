// T-0311 · REQ-03-05, REQ-03-06, REQ-03-09: `GET /produtos` — invólucro fino sobre
// `montarListaDeProdutos` (server/utils/mock-catalogo.ts), no mesmo padrão de `navegacao.get.ts`:
// a lógica (filtra, ordena, pagina, conta facetas) é testada direto, sem Nitro, em
// `mock-catalogo.spec.ts`, com as fixtures de verdade. Esta rota só liga `getQuery`/`simularRede`
// a ela — confirmada à mão contra `bin/pnpm dev` (categoria, aro, marca, ordem, página, vitrine).
import { createError, defineEventHandler, getQuery, setResponseHeader, setResponseStatus } from 'h3'
import { lerFixtureJson, simularRede } from '../../utils/mock'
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
    ordem: comoTexto(query.ordem),
    pagina: comoNumero(query.pagina),
    porPagina: comoNumero(query.porPagina),
  }
}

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

  const [produtos, categorias] = await Promise.all([
    lerFixtureJson('_base/produtos') as Promise<ProdutoBase[]>,
    lerFixtureJson('_base/categorias') as Promise<CategoriaBase[]>,
  ])

  const resultado = montarListaDeProdutos(produtos, categorias, filtrosDaQuery(query))

  if (!resultado.ok) {
    throw createError({ statusCode: 404, statusMessage: 'Categoria não encontrada' })
  }

  return resultado.corpo
})
