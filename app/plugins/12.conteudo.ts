import { getQuery, setResponseHeader } from 'h3'
import {
  criarHttpConteudoRepository,
  criarHttpNavegacaoRepository,
  SIMBOLO_CONTEUDO_REPOSITORY,
  SIMBOLO_NAVEGACAO_REPOSITORY,
} from '~~/layers/conteudo'
import type { ConteudoRepository, NavegacaoRepository } from '~~/layers/conteudo'
import { erroDeRede, falha, useClienteHttp } from '~~/layers/shared'

// T-0204 · REQ-02-01 (ADR 0002): único lugar que chama `criarHttpNavegacaoRepository`. Roda uma
// vez por app Vue — no servidor, uma vez por requisição (SSR do Nuxt), igual ao `01.http.ts`: o
// `ClienteHttp` injetado já é o do visitante da requisição atual (T-0118), então o repositório
// criado aqui nunca é compartilhado entre requisições.
// T-0906 · REQ-09-16: o `ConteudoRepository` (a Home; depois políticas e institucional) nasce no
// mesmo plugin, com o mesmo `ClienteHttp` — o único lugar que chama `criarHttpConteudoRepository`.
export default defineNuxtPlugin((nuxtApp) => {
  const clienteHttp = useClienteHttp()
  const repositorio = criarHttpNavegacaoRepository(clienteHttp)
  nuxtApp.vueApp.provide(SIMBOLO_NAVEGACAO_REPOSITORY, paraTestesEmDev(repositorio))
  nuxtApp.vueApp.provide(
    SIMBOLO_CONTEUDO_REPOSITORY,
    conteudoParaTestesEmDev(criarHttpConteudoRepository(clienteHttp)),
  )
})

// T-0205: o e2e (tests/e2e/layout.spec.ts) precisa provar duas coisas que o Playwright não vê do
// navegador — a busca a `/navegacao` roda dentro do próprio processo do servidor (nunca passa
// pela rede do browser) — e precisa de um jeito de simular a falha dela sem derrubar o SSR
// (`?_falha=500` do mock não ajuda aqui: não há como apontar para "só a busca de /navegacao
// desta página"). As duas só existem em desenvolvimento (`import.meta.dev` cai por tree-shaking
// em produção) e não mudam o contrato do repositório para quem usa `useNavegacao()`.
function paraTestesEmDev(repositorio: NavegacaoRepository): NavegacaoRepository {
  if (!import.meta.dev) return repositorio

  const evento = useRequestEvent()
  const simularFalha = Boolean(evento && getQuery(evento)._falha_navegacao === '500')
  let chamadas = 0

  return {
    obter: () => {
      chamadas += 1
      if (evento) setResponseHeader(evento, 'x-dev-chamadas-navegacao', String(chamadas))
      if (simularFalha)
        return Promise.resolve(falha(erroDeRede('falha simulada: _falha_navegacao=500')))
      return repositorio.obter()
    },
  }
}

// T-1012 · REQ-10-11: o mesmo problema da navegação, para as páginas de política — a lista do
// menu e a política são buscadas no servidor (vão no HTML, SEO), fora do alcance do `page.route`
// do Playwright. `?_falha_politicas=500` derruba só a lista; `?_falha_politica=500`, só a página.
// Só em desenvolvimento, no servidor (no navegador não há evento: o "Tentar de novo" busca de
// verdade).
function conteudoParaTestesEmDev(repositorio: ConteudoRepository): ConteudoRepository {
  if (!import.meta.dev) return repositorio
  const evento = useRequestEvent()
  if (!evento) return repositorio

  const consulta = getQuery(evento)
  const falhar = (metodo: string): boolean => consulta[`_falha_${metodo}`] === '500'
  const simulada = (metodo: string) =>
    Promise.resolve(falha(erroDeRede(`falha simulada: _falha_${metodo}=500`)))

  return {
    paginaInicial: () => repositorio.paginaInicial(),
    politicas: () => (falhar('politicas') ? simulada('politicas') : repositorio.politicas()),
    politica: (slug) => (falhar('politica') ? simulada('politica') : repositorio.politica(slug)),
    institucional: () =>
      falhar('institucional') ? simulada('institucional') : repositorio.institucional(),
    // T-2105: `?_falha_pagina=500` derruba a landing page (`/lp/{slug}`).
    pagina: (slug) => (falhar('pagina') ? simulada('pagina') : repositorio.pagina(slug)),
  }
}
