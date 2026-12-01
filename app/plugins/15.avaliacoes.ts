import { criarHttpAvaliacoesGateway, SIMBOLO_AVALIACOES_GATEWAY } from '~~/layers/avaliacoes'
import { useClienteHttp } from '~~/layers/shared'

// T-0710 · REQ-07-07, REQ-07-09 (ADR 0002, ADR 0012): único lugar que chama
// `criarHttpAvaliacoesGateway`. Roda uma vez por app Vue — no servidor, uma vez por requisição,
// igual a `14.entrega.ts`. "15": o 14 da task já é de Entrega (T-0416).
export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.provide(SIMBOLO_AVALIACOES_GATEWAY, criarHttpAvaliacoesGateway(useClienteHttp()))
})
