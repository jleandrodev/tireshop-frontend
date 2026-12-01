import { criarHttpLojaRepository, SIMBOLO_LOJA_REPOSITORY } from '~~/layers/lojas'
import { useClienteHttp } from '~~/layers/shared'

// T-1212 · REQ-12-24 (ADR 0002, ADR 0009): único lugar que chama `criarHttpLojaRepository`. Roda
// uma vez por app Vue — no servidor, uma vez por requisição (SSR do Nuxt), igual a
// `10.catalogo.ts`. "11" é o número reservado a Lojas em docs/architecture.md.
export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.provide(SIMBOLO_LOJA_REPOSITORY, criarHttpLojaRepository(useClienteHttp()))
})
