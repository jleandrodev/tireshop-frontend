import { falha, ok, type Result } from '#layers/shared'
import { PrazoEntrega } from '../../domain/prazo-entrega'
import type { ErroDeEntrega, FreteGateway, PedidoDeSimulacao } from '../../domain/portas'
import { SimulacaoDeFrete } from '../../domain/simulacao-de-frete'

// T-0407 (docs/testing.md, "Portas falsas"): em memória. Por padrão responde a simulação de
// `frete-simulacao.json` (2 a 4 dias úteis, frete grátis), no tipo pedido; guarda os pedidos
// recebidos para o teste conferir o que chegou à porta. `segurar()` deixa a resposta pendente
// até `soltar()` — para a tela provar o estado "Calculando…".
export type FreteGatewayFalso = FreteGateway & {
  programarSucesso: (simulacao: SimulacaoDeFrete) => void
  programarFalha: (erro: ErroDeEntrega) => void
  segurar: () => void
  soltar: () => void
  readonly chamadas: PedidoDeSimulacao[]
}

export function umaSimulacaoPadrao(tipo: PedidoDeSimulacao['tipo'] = 'endereco'): SimulacaoDeFrete {
  const prazo = PrazoEntrega.de(2, 4)
  if (!prazo.ok) throw new Error('prazo de prova inválido')
  return SimulacaoDeFrete.de({ prazo: prazo.valor, frete: 'gratis', tipo })
}

export function criarFreteGatewayFalso(): FreteGatewayFalso {
  let resposta: Result<SimulacaoDeFrete, ErroDeEntrega> | undefined
  let pendente: Promise<void> | undefined
  let liberar: (() => void) | undefined
  const chamadas: PedidoDeSimulacao[] = []

  return {
    chamadas,
    programarSucesso: (simulacao) => {
      resposta = ok(simulacao)
    },
    programarFalha: (erro) => {
      resposta = falha(erro)
    },
    segurar: () => {
      pendente = new Promise((resolver) => {
        liberar = resolver
      })
    },
    soltar: () => {
      liberar?.()
      pendente = undefined
    },
    simular: async (pedido) => {
      chamadas.push(pedido)
      if (pendente) await pendente
      return resposta ?? ok(umaSimulacaoPadrao(pedido.tipo))
    },
  }
}
