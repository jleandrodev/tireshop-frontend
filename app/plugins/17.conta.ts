import { criarHttpContaGateway, SIMBOLO_CONTA_GATEWAY } from '~~/layers/conta'
import { useClienteHttp } from '~~/layers/shared'

// T-1439 · REQ-14-09 (ADR 0002): único lugar que chama `criarHttpContaGateway`. Roda uma vez por
// app Vue — no servidor, uma vez por requisição, igual a `13.carrinho.ts`.
export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.provide(SIMBOLO_CONTA_GATEWAY, criarHttpContaGateway(useClienteHttp()))
})
