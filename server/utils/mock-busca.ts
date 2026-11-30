// T-0506 · REQ-05-12, REQ-05-13: a lógica de `/busca/veiculos` em cascata — lógica pura (sem
// `#imports`, sem Nitro), mesmo padrão de `mock-catalogo.ts` (T-0311). As rotas
// (`busca/medidas.get.ts`, `busca/veiculos.get.ts`) são só o invólucro que liga `getQuery` a
// isto. Só a Hyundai tem dado de verdade no mock (28 fabricantes, mas o `modelos`/`versoes` da
// fixture são só os da Hyundai) — qualquer outro fabricante devolve listas vazias, com o aviso.
export type MedidaDoVeiculo = {
  readonly largura: number
  readonly altura: number
  readonly aro: string
  readonly rotulo: string
}

export type VersaoDoVeiculo = {
  readonly versao: string
  readonly ano: string
  readonly medidas: readonly MedidaDoVeiculo[]
}

export type VeiculoBase = {
  readonly fabricantes: readonly string[]
  readonly modelos: readonly string[]
  readonly versoes: readonly VersaoDoVeiculo[]
  readonly aviso: string
  readonly ilustrativo: boolean
}

export type FiltroDeVeiculoMock = {
  readonly fabricante?: string
  readonly modelo?: string
}

const FABRICANTE_COM_DADOS = 'Hyundai'
const MODELO_COM_DADOS = 'i30'

export function montarOpcoesDeVeiculo(base: VeiculoBase, filtro: FiltroDeVeiculoMock): VeiculoBase {
  const temDadosDoFabricante = filtro.fabricante === FABRICANTE_COM_DADOS

  if (!filtro.fabricante) {
    return { ...base, modelos: [], versoes: [] }
  }

  const modelos = temDadosDoFabricante ? base.modelos : []

  if (!filtro.modelo) {
    return { ...base, modelos, versoes: [] }
  }

  const versoes = temDadosDoFabricante && filtro.modelo === MODELO_COM_DADOS ? base.versoes : []

  return { ...base, modelos, versoes }
}
