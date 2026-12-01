import type { NuxtApp } from '#app'

// T-1214/T-1226: o `getCachedData` das buscas que o layout e a página fazem com a mesma chave
// (`lojas`; `loja:<slug>`). O padrão do Nuxt só reaproveita o payload na hidratação; no servidor,
// a segunda chamada com a mesma chave depois da primeira já resolvida busca de novo (o `dedupe`
// só junta promessas ainda pendentes). Aqui, a primeira busca de cada chave (`initial`) usa o que
// já está no payload desta página; recarregar ("Tentar de novo") busca de verdade.
export function reaproveitarDaPagina<T>(
  chave: string,
  nuxtApp: NuxtApp,
  contexto: { cause: string },
): T | undefined {
  if (contexto.cause !== 'initial' && !nuxtApp.isHydrating) return undefined
  return Object.hasOwn(nuxtApp.payload.data, chave) ? (nuxtApp.payload.data[chave] as T) : undefined
}
