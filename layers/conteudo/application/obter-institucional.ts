import type { Result } from '#layers/shared'
import type { Institucional } from '../domain/institucional'
import type { ConteudoRepository, ErroDeConteudo } from '../domain/portas'

// T-1102 · REQ-11-12: o conteúdo do Sobre nós. A falha sai como `Result`, sem lançar: a página
// mostra o estado de erro com "Tentar de novo". As lojas vêm do contexto Lojas, pela página.
export function obterInstitucional(
  repositorio: ConteudoRepository,
): Promise<Result<Institucional, ErroDeConteudo>> {
  return repositorio.institucional()
}
