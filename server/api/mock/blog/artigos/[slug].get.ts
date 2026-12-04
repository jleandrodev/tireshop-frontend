// T-1612: `GET /blog/artigos/{slug}` (proposta).
import { defineEventHandler, getQuery, getRouterParam } from 'h3'
import { lerBlogBase, montarArtigoDoBlog } from '../../../../utils/mock-blog'
import {
  entregarDoBlog,
  responderDoBlog,
  type PedidoDoBlog,
} from '../../../../utils/mock-blog-rota'
import { lerProdutosBaseDoBlog } from '../../../../utils/mock-blog-produtos'

export function responderArtigoDoBlog(opcoes: PedidoDoBlog & { slug: string }) {
  return responderDoBlog(opcoes, 'Artigo não encontrado', async () =>
    montarArtigoDoBlog(await lerBlogBase(), await lerProdutosBaseDoBlog(), opcoes.slug),
  )
}

export default defineEventHandler(async (event) => {
  const resposta = await responderArtigoDoBlog({
    query: getQuery(event),
    instancia: event.path,
    slug: getRouterParam(event, 'slug') ?? '',
  })
  return entregarDoBlog(event, resposta)
})
