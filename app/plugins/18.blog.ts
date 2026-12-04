import { getQuery } from 'h3'
import {
  criarHttpAvaliacoesDoArtigoGateway,
  criarHttpBlogRepository,
  SIMBOLO_AVALIACOES_DO_ARTIGO,
  SIMBOLO_BLOG_REPOSITORY,
  type AvaliacoesDoArtigoGateway,
  type BlogRepository,
} from '~~/layers/blog'
import { erroDeRede, falha, useClienteHttp } from '~~/layers/shared'

// T-1613 · REQ-16-01 (ADR 0002): o único lugar que cria os adaptadores HTTP do blog.
export default defineNuxtPlugin((nuxtApp) => {
  const clienteHttp = useClienteHttp()
  nuxtApp.vueApp.provide(
    SIMBOLO_BLOG_REPOSITORY,
    blogParaTestesEmDev(criarHttpBlogRepository(clienteHttp)),
  )
  nuxtApp.vueApp.provide(
    SIMBOLO_AVALIACOES_DO_ARTIGO,
    avaliacoesParaTestesEmDev(criarHttpAvaliacoesDoArtigoGateway(clienteHttp)),
  )
})

// T-1626: as leituras do blog acontecem no servidor, fora do alcance do `page.route` do Playwright.
// `?_falha_blog=500` derruba as listas de artigos; `?_falha_avaliacoes=500`, as avaliações. Só em
// desenvolvimento, no servidor (no navegador não há evento: o "Tentar de novo" busca de verdade).
function simulando(parametro: string): boolean {
  if (!import.meta.dev) return false
  const evento = useRequestEvent()
  return Boolean(evento && getQuery(evento)[parametro] === '500')
}

function blogParaTestesEmDev(repositorio: BlogRepository): BlogRepository {
  if (!simulando('_falha_blog')) return repositorio
  return {
    ...repositorio,
    artigos: () => Promise.resolve(falha(erroDeRede('falha simulada: _falha_blog=500'))),
  }
}

function avaliacoesParaTestesEmDev(gateway: AvaliacoesDoArtigoGateway): AvaliacoesDoArtigoGateway {
  if (!simulando('_falha_avaliacoes')) return gateway
  return {
    ...gateway,
    listar: () => Promise.resolve(falha(erroDeRede('falha simulada: _falha_avaliacoes=500'))),
  }
}
