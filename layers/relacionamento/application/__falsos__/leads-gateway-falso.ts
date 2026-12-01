import { falha, ok, type Result } from '#layers/shared'
import type { InscricaoNewsletter } from '../../domain/inscricao-newsletter'
import type { PedidoAviso } from '../../domain/pedido-aviso'
import type {
  Confirmacao,
  ErroDeRelacionamento,
  ErroDoAviso,
  LeadsGateway,
} from '../../domain/portas'

// T-0215 (docs/testing.md, "Portas falsas"): implementação em memória, para o caso de uso testar
// sem rede nenhuma; guarda as chamadas recebidas para o teste conferir o que foi enviado.
// T-0408: `pedirAviso` responde com a mensagem de `confirmacao.json`, usando o e-mail recebido;
// `segurarAviso()` deixa a resposta pendente até `soltarAviso()` (estado "enviando" da tela).
export type LeadsGatewayFalso = LeadsGateway & {
  programarSucesso: (confirmacao: Confirmacao) => void
  programarFalha: (erro: ErroDeRelacionamento) => void
  programarFalhaDoAviso: (erro: ErroDoAviso) => void
  segurarAviso: () => void
  soltarAviso: () => void
  readonly chamadas: InscricaoNewsletter[]
  readonly chamadasDeAviso: PedidoAviso[]
}

export function criarLeadsGatewayFalso(): LeadsGatewayFalso {
  let resposta: Result<Confirmacao, ErroDeRelacionamento> = ok({
    mensagem: 'Inscrição confirmada.',
  })
  let falhaDoAviso: ErroDoAviso | undefined
  let pendente: Promise<void> | undefined
  let liberar: (() => void) | undefined
  const chamadas: InscricaoNewsletter[] = []
  const chamadasDeAviso: PedidoAviso[] = []

  return {
    chamadas,
    chamadasDeAviso,
    programarSucesso: (confirmacao) => {
      resposta = ok(confirmacao)
    },
    programarFalha: (erro) => {
      resposta = falha(erro)
    },
    programarFalhaDoAviso: (erro) => {
      falhaDoAviso = erro
    },
    segurarAviso: () => {
      pendente = new Promise((resolver) => {
        liberar = resolver
      })
    },
    soltarAviso: () => {
      liberar?.()
      pendente = undefined
    },
    assinar: async (inscricao) => {
      chamadas.push(inscricao)
      return resposta
    },
    pedirAviso: async (pedido) => {
      chamadasDeAviso.push(pedido)
      if (pendente) await pendente
      if (falhaDoAviso) return falha(falhaDoAviso)
      return ok({
        mensagem: `Pronto: avisamos ${pedido.email.valor} assim que o pneu voltar ao estoque.`,
      })
    },
  }
}
