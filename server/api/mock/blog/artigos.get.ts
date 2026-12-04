// T-1612: `GET /blog/artigos` — a lista, por categoria e autor (proposta).
import { defineEventHandler, getQuery } from 'h3'
import { lerBlogBase, montarArtigosDoBlog } from '../../../utils/mock-blog'
import { entregarDoBlog, responderDoBlog, type PedidoDoBlog } from '../../../utils/mock-blog-rota'

export function responderArtigosDoBlog(opcoes: PedidoDoBlog) {
  return responderDoBlog(opcoes, 'Página não encontrada', async () =>
    montarArtigosDoBlog(await lerBlogBase(), opcoes.query),
  )
}

export default defineEventHandler(async (event) => {
  const resposta = await responderArtigosDoBlog({
    query: getQuery(event),
    instancia: event.path,
  })
  return entregarDoBlog(event, resposta)
})
