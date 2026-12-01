import type { ErroDeContrato, ErroDeRede } from '#layers/shared'

// T-1201/T-1205 · REQ-12-23 (docs/domain/lojas.md, "Erros"): os erros do contexto Lojas.
// `ValorDeLojaInvalido` é o que os value objects e o agregado devolvem na criação (o adaptador o
// traduz para `ErroDeContrato`, com o caminho do campo); `ErroDeLojas` é a união fechada do que a
// porta pode devolver além do sucesso; `LojaNaoEncontrada` é o 404 (a página responde 404).
export type ValorDeLojaInvalido = {
  readonly tipo: 'ValorDeLojaInvalido'
  readonly motivo: string
}

export type LojaNaoEncontrada = {
  readonly tipo: 'LojaNaoEncontrada'
  readonly slug: string
}

export type ErroDeLojas = ErroDeRede | ErroDeContrato

export function valorDeLojaInvalido(motivo: string): ValorDeLojaInvalido {
  return { tipo: 'ValorDeLojaInvalido', motivo }
}

export function lojaNaoEncontrada(slug: string): LojaNaoEncontrada {
  return { tipo: 'LojaNaoEncontrada', slug }
}
