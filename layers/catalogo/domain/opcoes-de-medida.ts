import { Medida } from './medida'

// T-0501 · REQ-05-02, REQ-05-04 (docs/domain/catalogo.md): a cascata largura → altura → aro que
// a busca por medida usa (3 abas: largura/altura/aro, e aro direto). Imutável — construído de
// uma vez a partir do que a API devolve (`GET /busca/medidas`, fora do escopo desta task).

type ParDeMedida = { readonly largura: number; readonly altura: number }

export class OpcoesDeMedida {
  private constructor(
    private readonly listaDeLarguras: readonly number[],
    private readonly alturasPorLargura: ReadonlyMap<number, readonly number[]>,
    private readonly arosPorMedida: ReadonlyMap<string, readonly string[]>,
    private readonly listaDeAros: readonly string[],
  ) {}

  larguras(): readonly number[] {
    return this.listaDeLarguras
  }

  alturasDe(largura: number): readonly number[] {
    return this.alturasPorLargura.get(largura) ?? []
  }

  arosDe(largura: number, altura: number): readonly string[] {
    return this.arosPorMedida.get(`${largura}/${altura}`) ?? []
  }

  aros(): readonly string[] {
    return this.listaDeAros
  }

  /** Mantém a ordem de `arosPorMedida` (a API já manda na ordem que a aba "Por aro" mostra). */
  medidasDoAro(aro: string): readonly ParDeMedida[] {
    const resultado: ParDeMedida[] = []
    for (const [chave, aros] of this.arosPorMedida) {
      if (!aros.includes(aro)) continue
      const [largura, altura] = chave.split('/').map(Number)
      resultado.push({ largura: largura!, altura: altura! })
    }
    return resultado
  }

  existe(medida: Medida): boolean {
    return this.arosDe(medida.largura, medida.altura).includes(medida.aro)
  }

  static de(dados: {
    larguras: readonly number[]
    alturasPorLargura: Record<string, readonly number[]>
    arosPorMedida: Record<string, readonly string[]>
    aros: readonly string[]
  }): OpcoesDeMedida {
    const alturasPorLargura = new Map(
      Object.entries(dados.alturasPorLargura).map(([largura, alturas]) => [
        Number(largura),
        alturas,
      ]),
    )
    const arosPorMedida = new Map(Object.entries(dados.arosPorMedida))

    return new OpcoesDeMedida(dados.larguras, alturasPorLargura, arosPorMedida, dados.aros)
  }
}
