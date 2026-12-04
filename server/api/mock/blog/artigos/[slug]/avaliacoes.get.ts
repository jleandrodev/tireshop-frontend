// T-1612: `GET /blog/artigos/{slug}/avaliacoes` — só as aprovadas (proposta).
import { defineEventHandler, getQuery, getRouterParam } from 'h3'
import { lerBlogBase, montarAvaliacoesDoArtigo } from '../../../../../utils/mock-blog'
import {
  entregarDoBlog,
  responderDoBlog,
  type PedidoDoBlog,
} from '../../../../../utils/mock-blog-rota'

export function responderAvaliacoesDoArtigo(opcoes: PedidoDoBlog & { slug: string }) {
  return responderDoBlog(opcoes, 'Artigo não encontrado', async () =>
    montarAvaliacoesDoArtigo(await lerBlogBase(), opcoes.slug, opcoes.query.pagina),
  )
}

export default defineEventHandler(async (event) => {
  const resposta = await responderAvaliacoesDoArtigo({
    query: getQuery(event),
    instancia: event.path,
    slug: getRouterParam(event, 'slug') ?? '',
  })
  return entregarDoBlog(event, resposta)
})
