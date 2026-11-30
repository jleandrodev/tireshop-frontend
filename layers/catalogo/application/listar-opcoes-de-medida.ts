import type { Result } from '#layers/shared'
import type { OpcoesDeMedida } from '../domain/opcoes-de-medida'
import type { BuscaPneuGateway, ErroDeCatalogo } from '../domain/portas'

// T-0503 · REQ-05-05: só repassa a porta, mesmo padrão de `obterNavegacao` (T-0201).
export function listarOpcoesDeMedida(
  gateway: BuscaPneuGateway,
): Promise<Result<OpcoesDeMedida, ErroDeCatalogo>> {
  return gateway.obterOpcoesDeMedida()
}
