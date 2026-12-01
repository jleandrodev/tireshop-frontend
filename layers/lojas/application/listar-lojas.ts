import type { Result } from '#layers/shared'
import type { ErroDeLojas } from '../domain/erros'
import type { HubDeLojas } from '../domain/hub-de-lojas'
import type { LojaRepository } from '../domain/portas'

// T-1205 · REQ-12-01 (docs/domain/lojas.md): o hub, os cartões do Sobre nós, o mega menu e a seção
// de lojas da Home. Só repassa a porta (mesmo padrão de `obterCategoria`, T-0307): hub sem lojas é
// sucesso; erro da porta sai como `Result`, sem lançar.
export function listarLojas(repositorio: LojaRepository): Promise<Result<HubDeLojas, ErroDeLojas>> {
  return repositorio.listar()
}
