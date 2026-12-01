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
import { ConfirmacaoSchema } from './newsletter.schema'

const ENDPOINT = 'POST /newsletter'

// `/newsletter` não tem parâmetro: 404 (NaoEncontrado) do ErroDoKernel não faz sentido aqui, mas
// o ClienteHttp o admite para qualquer endpoint. Vira ErroDeContrato (mesmo padrão de
// http-navegacao-repository.ts).
function paraErroDeRelacionamento(erro: ErroDoKernel): ErroDeRelacionamento {
  if (erro.tipo === 'NaoEncontrado') {
    return erroDeContrato(ENDPOINT, '', 'resposta inesperada do servidor: NaoEncontrado')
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
