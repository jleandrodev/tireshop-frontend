import { criarHttpCarrinhoRepository, SIMBOLO_CARRINHO_REPOSITORY } from '~~/layers/carrinho'
import { useClienteHttp } from '~~/layers/shared'

// T-0608 · REQ-06-08 (ADR 0002): único lugar que chama `criarHttpCarrinhoRepository`. Roda uma
// vez por app Vue — no servidor, uma vez por requisição, igual a `10.catalogo.ts`. A leitura do
// carrinho em si só acontece no navegador (`useCarrinho`, ao montar).
export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.provide(SIMBOLO_CARRINHO_REPOSITORY, criarHttpCarrinhoRepository(useClienteHttp()))
})
