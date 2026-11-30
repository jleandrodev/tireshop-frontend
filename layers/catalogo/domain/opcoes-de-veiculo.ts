import type { Medida } from './medida'

// T-0503 · REQ-05-05, REQ-05-13 (docs/domain/catalogo.md): a busca por veículo é em cascata —
// fabricante, depois modelo, depois versão. Tipo passivo, mesmo padrão de `OpcoesDeMedida`
// (sem invariante própria: o que a porta devolve já vem filtrado pelo que foi pedido).
export type VersaoDeVeiculo = {
  readonly versao: string
  readonly ano: string
  readonly medidas: readonly Medida[]
}

export type OpcoesDeVeiculo = {
  readonly fabricantes: readonly string[]
  readonly modelos?: readonly string[]
  readonly versoes?: readonly VersaoDeVeiculo[]
  readonly aviso: string
  readonly ilustrativo: boolean
}

export type FiltroDeVeiculo = {
  readonly fabricante?: string
  readonly modelo?: string
}
