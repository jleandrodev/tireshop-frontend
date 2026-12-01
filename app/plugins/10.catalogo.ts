import {
  criarComparacaoSessionStore,
  criarHttpBuscaPneuGateway,
  criarHttpCategoriaRepository,
  criarHttpProdutoRepository,
  SIMBOLO_BUSCA_PNEU_GATEWAY,
  SIMBOLO_CATEGORIA_REPOSITORY,
  SIMBOLO_COMPARACAO_STORE,
  SIMBOLO_PRODUTO_REPOSITORY,
} from '~~/layers/catalogo'
import { useClienteHttp } from '~~/layers/shared'

// T-0312 · REQ-03-07 (ADR 0002): único lugar que chama `criarHttpProdutoRepository` e
// `criarHttpCategoriaRepository`. Roda uma vez por app Vue — no servidor, uma vez por requisição
// (SSR do Nuxt), igual a `12.conteudo.ts` e `16.relacionamento.ts`. `criarHttpBuscaPneuGateway`
// (T-0507) entra no mesmo plugin: mesmo contexto "catalogo", mesmo `ClienteHttp`.
// T-0810 · REQ-08-02: a sessão do navegador do Comparar também nasce aqui. `compararProdutos` e
// `listarCandidatos` saem do `ProdutoRepository` acima, por `useCatalogo()`. No servidor, a sessão
// é vazia e não grava nada (o adaptador confere se há `sessionStorage`).
export default defineNuxtPlugin((nuxtApp) => {
  const clienteHttp = useClienteHttp()
  nuxtApp.vueApp.provide(SIMBOLO_PRODUTO_REPOSITORY, criarHttpProdutoRepository(clienteHttp))
  nuxtApp.vueApp.provide(SIMBOLO_CATEGORIA_REPOSITORY, criarHttpCategoriaRepository(clienteHttp))
  nuxtApp.vueApp.provide(SIMBOLO_BUSCA_PNEU_GATEWAY, criarHttpBuscaPneuGateway(clienteHttp))
  nuxtApp.vueApp.provide(SIMBOLO_COMPARACAO_STORE, criarComparacaoSessionStore())
})
