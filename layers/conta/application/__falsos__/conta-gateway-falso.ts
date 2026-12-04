import { ok, type Result } from '#layers/shared'
import type { ContaGateway, ErroDaConta } from '../../domain/portas'

// T-1439 (docs/testing.md, "Portas falsas"): a porta da conta em memória. `programar` define o
// que um método devolve; `chamadas` guarda o que foi pedido.
export type ContaGatewayFalso = ContaGateway & {
  programar: (metodo: keyof ContaGateway, resposta: Result<unknown, ErroDaConta>) => void
  readonly chamadas: { metodo: keyof ContaGateway; argumentos: readonly unknown[] }[]
}

const METODOS: readonly (keyof ContaGateway)[] = [
  'obterSessao',
  'entrar',
  'sair',
  'cadastrar',
  'recuperarSenha',
  'obterPerfil',
  'salvarPerfil',
  'trocarSenha',
  'listarPedidos',
  'obterPedido',
  'listarEnderecos',
  'criarEndereco',
  'alterarEndereco',
  'removerEndereco',
]

export function criarContaGatewayFalso(): ContaGatewayFalso {
  const respostas = new Map<keyof ContaGateway, Result<unknown, ErroDaConta>>()
  const chamadas: ContaGatewayFalso['chamadas'] = []
  const metodos = Object.fromEntries(
    METODOS.map((metodo) => [
      metodo,
      async (...argumentos: unknown[]) => {
        chamadas.push({ metodo, argumentos })
        return respostas.get(metodo) ?? ok(undefined)
      },
    ]),
  ) as unknown as ContaGateway

  return {
    ...metodos,
    chamadas,
    programar: (metodo, resposta) => respostas.set(metodo, resposta),
  }
}
