// T-1612: `GET /blog/autores` (proposta).
import { defineEventHandler, getQuery } from 'h3'
import { lerBlogBase, montarAutoresDoBlog } from '../../../utils/mock-blog'
import { entregarDoBlog, responderDoBlog, type PedidoDoBlog } from '../../../utils/mock-blog-rota'

export function responderAutoresDoBlog(opcoes: PedidoDoBlog) {
  return responderDoBlog(opcoes, 'Página não encontrada', async () =>
    montarAutoresDoBlog(await lerBlogBase()),
  )
}

export default defineEventHandler(async (event) => {
  const resposta = await responderAutoresDoBlog({
    query: getQuery(event),
    instancia: event.path,
  })
  return entregarDoBlog(event, resposta)
})
