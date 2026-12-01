import type { ChaveDaLinha, LinhaDaComparacao } from './linhas-da-comparacao'

// T-0803 · REQ-08-08, REQ-08-09, REQ-08-10 (docs/domain/catalogo.md, `Comparacao`): o que a
// tabela realça, o que "Só as diferenças" esconde e quando avisar de medidas diferentes — funções
// puras sobre as linhas da T-0802. A tela só recebe o resultado (T-0812 não calcula nada).

export const AVISO_DE_MEDIDAS_DIFERENTES =
  'Atenção: são medidas diferentes. Compare só pneus que servem no mesmo veículo.'

/** Por linha comparável, os códigos dos produtos com o melhor valor: o menor preço; o maior
 *  índice de carga, de velocidade, treadwear e nota. Empate realça todos; linha com todos iguais
 *  não realça ninguém. Célula sem valor ("—") nunca é a melhor e fica fora da conta. */
export function melhorPorLinha(
  linhas: readonly LinhaDaComparacao[],
): ReadonlyMap<ChaveDaLinha, ReadonlySet<string>> {
  const melhores = new Map<ChaveDaLinha, ReadonlySet<string>>()

  for (const linha of linhas) {
    if (linha.criterio === 'nenhum') continue
    const comValor = linha.celulas.filter(
      (celula): celula is typeof celula & { valor: number } => celula.valor !== undefined,
    )
    if (comValor.length === 0) continue

    const valores = comValor.map((celula) => celula.valor)
    const menor = Math.min(...valores)
    const maior = Math.max(...valores)
    if (menor === maior) continue

    const alvo = linha.criterio === 'menor' ? menor : maior
    melhores.set(
      linha.chave,
      new Set(comValor.filter((celula) => celula.valor === alvo).map((celula) => celula.produtoId)),
    )
  }

  return melhores
}

/** As linhas em que todos os produtos mostram o mesmo (texto e detalhe). Com menos de 2
 *  produtos, nenhuma: não há diferença a esconder. */
export function linhasIguais(linhas: readonly LinhaDaComparacao[]): ReadonlySet<ChaveDaLinha> {
  const iguais = new Set<ChaveDaLinha>()

  for (const linha of linhas) {
    const [primeira, ...resto] = linha.celulas
    if (!primeira || resto.length === 0) continue
    const todasIguais = resto.every(
      (celula) => celula.texto === primeira.texto && celula.detalhe === primeira.detalhe,
    )
    if (todasIguais) iguais.add(linha.chave)
  }

  return iguais
}

/** Verdadeiro quando os produtos não têm todos a mesma medida (gera o aviso). */
export function medidasDiferentes(linhas: readonly LinhaDaComparacao[]): boolean {
  const medida = linhas.find((linha) => linha.chave === 'medida')
  if (!medida) return false
  return new Set(medida.celulas.map((celula) => celula.texto)).size > 1
}
