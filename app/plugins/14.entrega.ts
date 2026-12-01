import { criarHttpFreteGateway, SIMBOLO_FRETE_GATEWAY } from '~~/layers/entrega'
import { useClienteHttp } from '~~/layers/shared'

// T-0416 · REQ-04-09 (ADR 0002): único lugar que chama `criarHttpFreteGateway`. Roda uma vez por
// app Vue — no servidor, uma vez por requisição, igual a `10.catalogo.ts`. "14": 12 e 13 já são
// de Conteúdo e Carrinho (a numeração da task, `12.entrega.ts`, repetiria número).
export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.provide(SIMBOLO_FRETE_GATEWAY, criarHttpFreteGateway(useClienteHttp()))
})
