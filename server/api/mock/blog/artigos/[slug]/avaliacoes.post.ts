// T-1612 · REQ-16-05: `POST /blog/artigos/{slug}/avaliacoes` (proposta). Não grava nem registra o
// que chegou: valida pelo schema do contrato e responde 202, "vai para moderação". T-1802: recusa
// link no nome e no comentário (422 por campo), descarta em silêncio quem preencheu o campo-isca
// `website` (202 sem publicar) e recusa envio com menos de 3 s desde `renderizadoEm` (422, `geral`).
import { defineEventHandler, getQuery, getRouterParam, readBody } from 'h3'
import { EnvioDeAvaliacaoSchema } from '../../../../../../layers/blog/adapters/http/blog.schema'
import {
  faltaParaEnviar,
  MENSAGEM_COMENTARIO_COM_LINK,
  MENSAGEM_ENVIO_RAPIDO,
  MENSAGEM_NOME_COM_LINK,
  temLink,
} from '../../../../../../layers/blog/domain/bloqueio-de-links'
import { simularRede } from '../../../../../utils/mock'
import { lerBlogBase } from '../../../../../utils/mock-blog'
import {
  entregarDoBlog,
  naoEncontradoNoBlog,
  type PedidoDoBlog,
  type RespostaDoBlog,
} from '../../../../../utils/mock-blog-rota'

export async function responderEnvioDeAvaliacao(
  opcoes: PedidoDoBlog & { slug: string; corpo: unknown; agora?: number },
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

  const confirmacao = {
    tipo: 'ok' as const,
    corpo: {
      mensagem: 'Recebemos a sua avaliação. Ela aparece aqui depois de passar pela moderação.',
    },
  }
  // Campo-isca preenchido: parece sucesso, e nada é publicado nem guardado.
  if (lido.data.website !== '') return confirmacao

  const recusas: Array<{ campo: string; mensagem: string }> = []
  if (temLink(lido.data.nome)) {
    recusas.push({ campo: 'nome', mensagem: MENSAGEM_NOME_COM_LINK })
  }
  if (lido.data.comentario && temLink(lido.data.comentario)) {
    recusas.push({
      campo: 'comentario',
      mensagem: MENSAGEM_COMENTARIO_COM_LINK,
    })
  }
  const agora = opcoes.agora ?? Date.now()
  if (recusas.length === 0 && faltaParaEnviar(Date.parse(lido.data.renderizadoEm), agora) > 0) {
    recusas.push({
      campo: 'geral',
      mensagem: MENSAGEM_ENVIO_RAPIDO,
    })
  }
  if (recusas.length > 0) {
    return {
      tipo: 'invalido',
      corpo: {
        type: 'https://api.tireshop.com.br/erros/validacao',
        title: 'Dados inválidos',
        status: 422,
        detail: 'Confira os campos destacados.',
        erros: recusas,
      },
    }
  }

  return confirmacao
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
