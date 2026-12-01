// T-1211 · REQ-12-23, REQ-12-25: `GET /lojas/{slug}` — `responderLoja` é a lógica pura (testada
// sem Nitro, mesmo padrão de `responderProduto`); o `defineEventHandler` só liga `getQuery`,
// `getRouterParam` e as fixtures a ela. As 5 lojas vêm de `_base/lojas.json`; o slug de
// demonstração `curitiba-sem-banners` (a página `loja-curitiba-sem-banners.html` do protótipo,
// com o hero preto) vem de `loja-curitiba-sem-banners.json`. Slug inexistente: 404 em
// problem+json.
import {
  createError,
  defineEventHandler,
  getQuery,
  getRouterParam,
  setResponseHeader,
  setResponseStatus,
} from 'h3'
import { lerFixtureJson, simularRede, type Problema } from '../../../utils/mock'

export const SLUG_SEM_BANNERS = 'curitiba-sem-banners'

export type ResultadoDaLoja =
  | { tipo: 'desligado' }
  | { tipo: 'falha'; status: number; corpo: Problema }
  | { tipo: 'ok'; corpo: unknown }

export function problemaDeLojaNaoEncontrada(
  slug: string,
  instancia: string,
): Problema & { detail: string } {
  return {
    type: 'https://api.tireshop.com.br/erros/nao-encontrado',
    title: 'Loja não encontrada',
    status: 404,
    detail: `Não existe loja com o endereço ${slug}.`,
    instance: instancia,
  }
}

export async function responderLoja(opcoes: {
  query: Record<string, unknown>
  instancia: string
  slug: string
  lojas: readonly { readonly slug: string }[]
  lojaSemBanners: () => Promise<unknown>
}): Promise<ResultadoDaLoja> {
  const rede = await simularRede(opcoes.query, opcoes.instancia)
  if (rede.tipo !== 'pronto') return rede

  if (opcoes.slug === SLUG_SEM_BANNERS) return { tipo: 'ok', corpo: await opcoes.lojaSemBanners() }

  const loja = opcoes.lojas.find((item) => item.slug === opcoes.slug)
  if (!loja) {
    return {
      tipo: 'falha',
      status: 404,
      corpo: problemaDeLojaNaoEncontrada(opcoes.slug, `/lojas/${opcoes.slug}`),
    }
  }
  return { tipo: 'ok', corpo: loja }
}

export default defineEventHandler(async (event) => {
  const resultado = await responderLoja({
    query: getQuery(event),
    instancia: event.path,
    slug: getRouterParam(event, 'slug') ?? '',
    lojas: (await lerFixtureJson('_base/lojas')) as { slug: string }[],
    lojaSemBanners: () => lerFixtureJson('loja-curitiba-sem-banners'),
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
