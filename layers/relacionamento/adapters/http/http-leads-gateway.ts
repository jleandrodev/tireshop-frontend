import {
  erroDeContrato,
  falha,
  ok,
  type ClienteHttp,
  type ErroDoKernel,
  type Result,
} from '#layers/shared'
import { MENSAGEM_EMAIL_INVALIDO } from '../../domain/email'
import type {
  Confirmacao,
  ErroDeRelacionamento,
  ErroDoAviso,
  LeadsGateway,
} from '../../domain/portas'
import { ConfirmacaoDoContatoSchema } from './contato.schema'
import { ConfirmacaoSchema } from './newsletter.schema'

const ENDPOINT = 'POST /newsletter'

// `/newsletter` não tem parâmetro: 404 (NaoEncontrado) do ErroDoKernel não faz sentido aqui, mas
// o ClienteHttp o admite para qualquer endpoint. Vira ErroDeContrato (mesmo padrão de
// http-navegacao-repository.ts).
// T-1439: o mesmo vale para o 401 (`NaoAutorizado`): são formulários públicos.
function paraErroDeRelacionamento(erro: ErroDoKernel, endpoint = ENDPOINT): ErroDeRelacionamento {
  if (erro.tipo === 'NaoEncontrado' || erro.tipo === 'NaoAutorizado') {
    return erroDeContrato(endpoint, '', `resposta inesperada do servidor: ${erro.tipo}`)
  }
  return erro
}

// T-0412 · REQ-04-21: no Avise-me, o 422 é o e-mail que o servidor recusou — vira `EmailInvalido`
// com a mensagem dele (ou a padrão, se não vier); o 404 é produto que não existe e passa como
// `NaoEncontrado`. Nada é gravado no navegador: o e-mail só atravessa esta chamada.
function paraErroDoAviso(erro: ErroDoKernel): ErroDoAviso {
  if (erro.tipo === 'ErroDeValidacao') {
    const campo = erro.campos.find((c) => c.campo === 'email') ?? erro.campos[0]
    return { tipo: 'EmailInvalido', motivo: campo?.mensagem ?? MENSAGEM_EMAIL_INVALIDO }
  }
  if (erro.tipo === 'NaoAutorizado') {
    return erroDeContrato('POST /produtos/{id}/avise-me', '', 'resposta inesperada: NaoAutorizado')
  }
  return erro
}

// T-0216 · REQ-02-12, REQ-02-13 (ADR 0003): a única porta de saída que fala HTTP para o contexto
// Relacionamento. 422 e falha de rede já chegam prontos do `ClienteHttp` (ADR 0010).
export function criarHttpLeadsGateway(clienteHttp: ClienteHttp): LeadsGateway {
  return {
    assinar: async (inscricao): Promise<Result<Confirmacao, ErroDeRelacionamento>> => {
      const corpo = {
        email: inscricao.email.valor,
        whatsapp: inscricao.whatsapp?.valor ?? null,
      }
      const resultado = await clienteHttp.enviar('POST', '/newsletter', corpo, {
        schema: ConfirmacaoSchema,
      })
      if (!resultado.ok) return { ok: false, erro: paraErroDeRelacionamento(resultado.erro) }
      return { ok: true, valor: resultado.valor }
    },
    enviarContato: async (mensagem): Promise<Result<Confirmacao, ErroDeRelacionamento>> => {
      const resultado = await clienteHttp.enviar('POST', '/contato', mensagem, {
        schema: ConfirmacaoDoContatoSchema,
      })
      if (!resultado.ok) return falha(paraErroDeRelacionamento(resultado.erro, 'POST /contato'))
      return ok(resultado.valor)
    },
    pedirAviso: async (pedido): Promise<Result<Confirmacao, ErroDoAviso>> => {
      const caminho = `/produtos/${encodeURIComponent(pedido.produtoId)}/avise-me`
      const resultado = await clienteHttp.enviar(
        'POST',
        caminho,
        { email: pedido.email.valor },
        { schema: ConfirmacaoSchema },
      )
      if (!resultado.ok) return falha(paraErroDoAviso(resultado.erro))
      return ok(resultado.valor)
    },
  }
}
