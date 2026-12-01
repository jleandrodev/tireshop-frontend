import { getQuery, setResponseHeader } from 'h3'
import {
  criarHttpLojaRepository,
  SIMBOLO_LOJA_REPOSITORY,
  type LojaRepository,
} from '~~/layers/lojas'
import { erroDeRede, falha, useClienteHttp } from '~~/layers/shared'

// T-1212 · REQ-12-24 (ADR 0002, ADR 0009): único lugar que chama `criarHttpLojaRepository`. Roda
// uma vez por app Vue — no servidor, uma vez por requisição (SSR do Nuxt), igual a
// `10.catalogo.ts`. "11" é o número reservado a Lojas em docs/architecture.md.
export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.provide(
    SIMBOLO_LOJA_REPOSITORY,
    paraTestesEmDev(criarHttpLojaRepository(useClienteHttp())),
  )
})

// T-1214/T-1215/T-1226: o hub, o mega menu, o Sobre nós e a página de loja buscam as lojas no
// servidor (vão no HTML), fora do alcance do `page.route` do Playwright — o mesmo problema da
// navegação e das políticas (12.conteudo.ts). `?_falha_lojas=500` derruba `GET /lojas`;
// `?_falha_loja=500`, `GET /lojas/{slug}`. O cabeçalho `x-dev-chamadas-lojas` conta quantas vezes
// a página pediu `GET /lojas` no servidor ("uma vez por página"). Só em desenvolvimento, no
// servidor (no navegador não há evento: o "Tentar de novo" busca de verdade).
function paraTestesEmDev(repositorio: LojaRepository): LojaRepository {
  if (!import.meta.dev) return repositorio
  const evento = useRequestEvent()
  if (!evento) return repositorio

  const consulta = getQuery(evento)
  let chamadasAoHub = 0

  return {
    listar: () => {
      chamadasAoHub += 1
      setResponseHeader(evento, 'x-dev-chamadas-lojas', String(chamadasAoHub))
      if (consulta._falha_lojas === '500') {
        return Promise.resolve(falha(erroDeRede('falha simulada: _falha_lojas=500')))
      }
      return repositorio.listar()
    },
    obter: (slug) =>
      consulta._falha_loja === '500'
        ? Promise.resolve(falha(erroDeRede('falha simulada: _falha_loja=500')))
        : repositorio.obter(slug),
  }
}
