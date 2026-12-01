import { falha, ok, type Imagem, type Result } from '#layers/shared'
import { valorDeLojaInvalido, type ValorDeLojaInvalido } from './erros'

// T-1202 · REQ-12-16 (docs/domain/lojas.md): as marcas que a loja trabalha, em grupos. A tela
// mostra os grupos em guias, sempre na mesma ordem (pneus, freios, suspensão, filtros, óleo,
// outras), sem guia vazia, e **Pneus abre primeiro**. Toda marca é um logo: sem logo, a marca é
// recusada. O rótulo da guia é o que a API mandou ("Óleo de motor", "Outras marcas").
export const ORDEM_DOS_GRUPOS_DE_MARCAS = [
  'pneus',
  'freios',
  'suspensao',
  'filtros',
  'oleo',
  'outras',
] as const

export type TipoDeGrupoDeMarcas = (typeof ORDEM_DOS_GRUPOS_DE_MARCAS)[number]

export type Marca = {
  readonly nome: string
  readonly logo: Imagem
}

export type GrupoDeMarcas = {
  readonly grupo: TipoDeGrupoDeMarcas
  readonly rotulo: string
  readonly marcas: readonly Marca[]
}

export function criarMarca(dados: {
  nome: string
  logo: Imagem | null | undefined
}): Result<Marca, ValorDeLojaInvalido> {
  if (!dados.logo) return falha(valorDeLojaInvalido(`a marca "${dados.nome}" não tem logo`))
  return ok(Object.freeze({ nome: dados.nome, logo: dados.logo }))
}

/** Na ordem fixa, sem grupo vazio. Função pura: não muda a entrada. */
export function ordenarGruposDeMarcas(grupos: readonly GrupoDeMarcas[]): readonly GrupoDeMarcas[] {
  return grupos
    .filter((grupo) => grupo.marcas.length > 0)
    .sort(
      (a, b) =>
        ORDEM_DOS_GRUPOS_DE_MARCAS.indexOf(a.grupo) - ORDEM_DOS_GRUPOS_DE_MARCAS.indexOf(b.grupo),
    )
}

/** A guia que abre: Pneus; sem pneus, a primeira da ordem; sem grupo nenhum, nada. */
export function grupoInicial(grupos: readonly GrupoDeMarcas[]): TipoDeGrupoDeMarcas | undefined {
  const ordenados = ordenarGruposDeMarcas(grupos)
  return ordenados.find((grupo) => grupo.grupo === 'pneus')?.grupo ?? ordenados[0]?.grupo
}
