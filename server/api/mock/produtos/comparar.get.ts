// T-0809 · REQ-08-17: `GET /produtos/comparar?ids=…` — `responderComparar` é a lógica pura (testada
// sem Nitro, como `responderProduto`); o `defineEventHandler` só liga `getQuery` e a base de
// produtos a ela. Rota estática ao lado de `[id].get.ts`: o roteador do Nitro dá preferência ao
// segmento fixo, por isso `/produtos/comparar` nunca cai no produto de código "comparar".
import { createError, defineEventHandler, getQuery, setResponseHeader, setResponseStatus } from 'h3'
import { lerFixtureJson, simularRede, type Problema } from '../../../utils/mock'
import { lerCodigosParaComparar, montarComparacao } from '../../../utils/mock-catalogo'

export type ResultadoDaComparacao =
  | { tipo: 'desligado' }
  | { tipo: 'falha'; status: number; corpo: Problema }
  | { tipo: 'ok'; corpo: { itens: unknown[] } }

export function problemaDeQuantidadeDeCodigos(instancia: string) {
  return {
    type: 'https://api.tireshop.com.br/erros/validacao',
    title: 'Dados inválidos',
    status: 422,
    detail: 'Confira os campos destacados.',
    instance: instancia,
    erros: [{ campo: 'ids', mensagem: 'Informe de 2 a 4 códigos de produto.' }],
  }
}

export async function responderComparar(opcoes: {
  query: Record<string, unknown>
  instancia: string
  produtos: readonly { readonly id: string }[]
}): Promise<ResultadoDaComparacao> {
  const rede = await simularRede(opcoes.query, opcoes.instancia)
  if (rede.tipo !== 'pronto') return rede

  const itens = montarComparacao(opcoes.produtos, lerCodigosParaComparar(opcoes.query.ids))
  if (!itens) {
    return { tipo: 'falha', status: 422, corpo: problemaDeQuantidadeDeCodigos(opcoes.instancia) }
  }
  return { tipo: 'ok', corpo: { itens } }
}

export default defineEventHandler(async (event) => {
  const resultado = await responderComparar({
    query: getQuery(event),
    instancia: event.path,
    produtos: (await lerFixtureJson('_base/produtos')) as { id: string }[],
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
