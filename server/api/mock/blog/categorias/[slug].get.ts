// T-1612: `GET /blog/categorias/{slug}` (proposta).
import { defineEventHandler, getQuery, getRouterParam } from 'h3'
import { lerBlogBase, montarCategoriaDoBlog } from '../../../../utils/mock-blog'
import {
  entregarDoBlog,
  responderDoBlog,
  type PedidoDoBlog,
} from '../../../../utils/mock-blog-rota'

export function responderCategoriaDoBlog(opcoes: PedidoDoBlog & { slug: string }) {
  return responderDoBlog(opcoes, 'Categoria não encontrada', async () =>
    montarCategoriaDoBlog(await lerBlogBase(), opcoes.slug),
  )
}

export default defineEventHandler(async (event) => {
  const resposta = await responderCategoriaDoBlog({
    query: getQuery(event),
    instancia: event.path,
    slug: getRouterParam(event, 'slug') ?? '',
  })
  return entregarDoBlog(event, resposta)
})
