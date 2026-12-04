// T-1612 · REQ-16-05: `POST /blog/artigos/{slug}/avaliacoes` (proposta). Não grava nem registra o
// que chegou: valida pelo schema do contrato e responde 202, "vai para moderação".
import { defineEventHandler, getQuery, getRouterParam, readBody } from 'h3'
import { EnvioDeAvaliacaoSchema } from '../../../../../../layers/blog/adapters/http/blog.schema'
import { simularRede } from '../../../../../utils/mock'
import { lerBlogBase } from '../../../../../utils/mock-blog'
import {
  entregarDoBlog,
  naoEncontradoNoBlog,
  type PedidoDoBlog,
  type RespostaDoBlog,
} from '../../../../../utils/mock-blog-rota'

export async function responderEnvioDeAvaliacao(
  opcoes: PedidoDoBlog & { slug: string; corpo: unknown },
): Promise<RespostaDoBlog> {
  const rede = await simularRede(opcoes.query, opcoes.instancia)
  if (rede.tipo !== 'pronto') return rede

  const base = await lerBlogBase()
  if (!base.artigos.some((artigo) => artigo.slug === opcoes.slug)) {
    return naoEncontradoNoBlog(opcoes.instancia, 'Artigo não encontrado')
  }

  const lido = EnvioDeAvaliacaoSchema.safeParse(opcoes.corpo)
  if (!lido.success) {
    return {
      tipo: 'invalido',
      corpo: {
        type: 'https://api.tireshop.com.br/erros/validacao',
        title: 'Dados inválidos',
        status: 422,
        detail: 'Confira os campos destacados.',
        erros: lido.error.issues.map((problema) => ({
          campo: String(problema.path[0] ?? 'comentario'),
          mensagem: 'Confira este campo.',
        })),
      },
    }
  }

  return {
    tipo: 'ok',
    corpo: {
      mensagem: 'Recebemos a sua avaliação. Ela aparece aqui depois de passar pela moderação.',
    },
  }
}

export default defineEventHandler(async (event) => {
  const resposta = await responderEnvioDeAvaliacao({
    query: getQuery(event),
    instancia: event.path,
    slug: getRouterParam(event, 'slug') ?? '',
    corpo: await readBody(event),
  })
  return entregarDoBlog(event, resposta, 202)
})
