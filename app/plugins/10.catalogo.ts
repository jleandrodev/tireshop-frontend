import {
  criarHttpCategoriaRepository,
  criarHttpProdutoRepository,
  SIMBOLO_CATEGORIA_REPOSITORY,
  SIMBOLO_PRODUTO_REPOSITORY,
} from '~~/layers/catalogo'
import { useClienteHttp } from '~~/layers/shared'

// T-0312 · REQ-03-07 (ADR 0002): único lugar que chama `criarHttpProdutoRepository` e
// `criarHttpCategoriaRepository`. Roda uma vez por app Vue — no servidor, uma vez por requisição
// (SSR do Nuxt), igual a `12.conteudo.ts` e `16.relacionamento.ts`.
export default defineNuxtPlugin((nuxtApp) => {
  const clienteHttp = useClienteHttp()
  nuxtApp.vueApp.provide(SIMBOLO_PRODUTO_REPOSITORY, criarHttpProdutoRepository(clienteHttp))
  nuxtApp.vueApp.provide(SIMBOLO_CATEGORIA_REPOSITORY, criarHttpCategoriaRepository(clienteHttp))
})
