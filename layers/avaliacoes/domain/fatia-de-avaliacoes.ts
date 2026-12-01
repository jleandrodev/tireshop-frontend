// T-0704 · REQ-07-04, REQ-07-05 (docs/domain/avaliacoes.md): o carrossel do produto mostra as 6
// primeiras; a lista "Todas as avaliações" começa na 7ª e cresce de 5 em 5.
export const AVALIACOES_NO_CARROSSEL = 6
export const AVALIACOES_POR_VEZ = 5

/** Quantas avaliações ainda faltam mostrar na lista, com `exibidas` já na tela (fora o carrossel). */
export function restantes(total: number, exibidas: number): number {
  return Math.max(0, total - AVALIACOES_NO_CARROSSEL - exibidas)
}

export function temMais(quantasRestam: number): boolean {
  return quantasRestam > 0
}
