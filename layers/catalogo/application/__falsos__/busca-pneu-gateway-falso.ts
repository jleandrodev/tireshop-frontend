import { falha, ok, type Result } from '#layers/shared'
import type { ErroDeCatalogo, BuscaPneuGateway } from '../../domain/portas'
import type { OpcoesDeMedida } from '../../domain/opcoes-de-medida'
import type { FiltroDeVeiculo, OpcoesDeVeiculo } from '../../domain/opcoes-de-veiculo'

// T-0503 (docs/testing.md, "Portas falsas"): implementação em memória — guarda os filtros
// recebidos em `obterVeiculos`, pra `listarVeiculos` provar o que repassou (ou não chamou).
export type BuscaPneuGatewayFalso = BuscaPneuGateway & {
  programarSucessoDeMedida: (opcoes: OpcoesDeMedida) => void
  programarSucessoDeVeiculos: (opcoes: OpcoesDeVeiculo) => void
  programarFalhaDeVeiculos: (erro: ErroDeCatalogo) => void
  readonly chamadas: Array<FiltroDeVeiculo | undefined>
}

export function criarBuscaPneuGatewayFalso(): BuscaPneuGatewayFalso {
  let respostaDeMedida: Result<OpcoesDeMedida, ErroDeCatalogo> | undefined
  let respostaDeVeiculos: Result<OpcoesDeVeiculo, ErroDeCatalogo> | undefined
  const chamadas: Array<FiltroDeVeiculo | undefined> = []

  return {
    chamadas,
    programarSucessoDeMedida: (opcoes) => {
      respostaDeMedida = ok(opcoes)
    },
    programarSucessoDeVeiculos: (opcoes) => {
      respostaDeVeiculos = ok(opcoes)
    },
    programarFalhaDeVeiculos: (erro) => {
      respostaDeVeiculos = falha(erro)
    },
    obterOpcoesDeMedida: async () => {
      if (!respostaDeMedida) {
        throw new Error('BuscaPneuGatewayFalso: programe a resposta de medida antes de chamar')
      }
      return respostaDeMedida
    },
    obterVeiculos: async (filtro) => {
      chamadas.push(filtro)
      if (!respostaDeVeiculos) {
        throw new Error('BuscaPneuGatewayFalso: programe a resposta de veículos antes de chamar')
      }
      return respostaDeVeiculos
    },
  }
}
