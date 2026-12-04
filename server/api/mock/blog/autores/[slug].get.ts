// T-1612: `GET /blog/autores/{slug}` (proposta).
import { defineEventHandler, getQuery, getRouterParam } from 'h3'
import { lerBlogBase, montarAutorDoBlog } from '../../../../utils/mock-blog'
import {
  entregarDoBlog,
  responderDoBlog,
  type PedidoDoBlog,
} from '../../../../utils/mock-blog-rota'

export function responderAutorDoBlog(opcoes: PedidoDoBlog & { slug: string }) {
  return responderDoBlog(opcoes, 'Autor não encontrado', async () =>
    montarAutorDoBlog(await lerBlogBase(), opcoes.slug),
  )
}

export default defineEventHandler(async (event) => {
  const resposta = await responderAutorDoBlog({
    query: getQuery(event),
    instancia: event.path,
    slug: getRouterParam(event, 'slug') ?? '',
  })
  return entregarDoBlog(event, resposta)
})
