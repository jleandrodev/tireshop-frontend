import {
  erroDeValidacao,
  falha,
  type ErroDeValidacao,
  type Pagina,
  type Result,
} from '#layers/shared'
import type { Avaliacao } from '../domain/avaliacao'
import type { AvaliacoesGateway, ErroDeAvaliacoes } from '../domain/portas'

// T-0704 · REQ-07-04, REQ-07-05: a lista "Todas as avaliações", de 5 em 5 a partir da 7ª. A
// página 1 é a primeira fatia da lista; página além da última volta vazia, com sucesso.
export async function listarAvaliacoesDoProduto(
  gateway: AvaliacoesGateway,
  produtoId: string,
  pagina: number,
): Promise<Result<Pagina<Avaliacao>, ErroDeAvaliacoes | ErroDeValidacao>> {
  if (!produtoId.trim()) {
    return falha(erroDeValidacao([{ campo: 'produtoId', mensagem: 'Código do produto vazio.' }]))
  }
  if (!Number.isInteger(pagina) || pagina < 1) {
    return falha(erroDeValidacao([{ campo: 'pagina', mensagem: `Página inválida: ${pagina}.` }]))
  }
  return gateway.doProduto(produtoId, pagina)
}
