// T-1612: `GET /blog` — a home do blog (proposta).
import { defineEventHandler, getQuery } from 'h3'
import { lerBlogBase, montarPaginaDoBlog } from '../../utils/mock-blog'
import { entregarDoBlog, responderDoBlog, type PedidoDoBlog } from '../../utils/mock-blog-rota'

export function responderPaginaDoBlog(opcoes: PedidoDoBlog) {
  return responderDoBlog(opcoes, 'Página não encontrada', async () =>
    montarPaginaDoBlog(await lerBlogBase()),
  )
}

export default defineEventHandler(async (event) => {
  const resposta = await responderPaginaDoBlog({
    query: getQuery(event),
    instancia: event.path,
  })
  return entregarDoBlog(event, resposta)
})
