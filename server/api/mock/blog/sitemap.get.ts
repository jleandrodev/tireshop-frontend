// T-1612: `GET /blog/sitemap` — o que o blog publica (proposta).
import { defineEventHandler, getQuery } from 'h3'
import { lerBlogBase, montarSitemapDoBlog } from '../../../utils/mock-blog'
import { entregarDoBlog, responderDoBlog, type PedidoDoBlog } from '../../../utils/mock-blog-rota'

export function responderSitemapDoBlog(opcoes: PedidoDoBlog) {
  return responderDoBlog(opcoes, 'Página não encontrada', async () =>
    montarSitemapDoBlog(await lerBlogBase()),
  )
}

export default defineEventHandler(async (event) => {
  const resposta = await responderSitemapDoBlog({
    query: getQuery(event),
    instancia: event.path,
  })
  return entregarDoBlog(event, resposta)
})
