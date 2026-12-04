// T-1612: `GET /blog/categorias` (proposta).
import { defineEventHandler, getQuery } from 'h3'
import { lerBlogBase, montarCategoriasDoBlog } from '../../../utils/mock-blog'
import { entregarDoBlog, responderDoBlog, type PedidoDoBlog } from '../../../utils/mock-blog-rota'

export function responderCategoriasDoBlog(opcoes: PedidoDoBlog) {
  return responderDoBlog(opcoes, 'Página não encontrada', async () =>
    montarCategoriasDoBlog(await lerBlogBase()),
  )
}

export default defineEventHandler(async (event) => {
  const resposta = await responderCategoriasDoBlog({
    query: getQuery(event),
    instancia: event.path,
  })
  return entregarDoBlog(event, resposta)
})
