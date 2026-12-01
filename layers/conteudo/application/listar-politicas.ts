import type { Result } from '#layers/shared'
import type { ResumoDePolitica } from '../domain/menu-de-politicas'
import type { ConteudoRepository, ErroDeConteudo } from '../domain/portas'

// T-1003 · REQ-10-02, REQ-10-11: os itens do menu lateral, na ordem da porta. A falha é um
// `Result`, sem lançar: o menu mostra o erro no lugar dele e o texto da política continua.
export function listarPoliticas(
  repositorio: ConteudoRepository,
): Promise<Result<ResumoDePolitica[], ErroDeConteudo>> {
  return repositorio.politicas()
}
