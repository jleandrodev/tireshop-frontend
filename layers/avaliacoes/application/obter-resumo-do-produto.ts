import { erroDeValidacao, falha, mapear, type ErroDeValidacao, type Result } from '#layers/shared'
import { AVALIACOES_NO_CARROSSEL } from '../domain/fatia-de-avaliacoes'
import type { AvaliacoesGateway, ErroDeAvaliacoes } from '../domain/portas'
import type { ResumoAvaliacoes } from '../domain/resumo-avaliacoes'

// T-0703 · REQ-07-03, REQ-07-07: a nota do produto e os 6 depoimentos do carrossel. Se a API
// mandar mais, o carrossel fica com os 6 primeiros (a lista começa na 7ª: não pode repetir).
export async function obterResumoDoProduto(
  gateway: AvaliacoesGateway,
  produtoId: string,
): Promise<Result<ResumoAvaliacoes, ErroDeAvaliacoes | ErroDeValidacao>> {
  if (!produtoId.trim()) {
    return falha(erroDeValidacao([{ campo: 'produtoId', mensagem: 'Código do produto vazio.' }]))
  }
  const resultado = await gateway.resumoDoProduto(produtoId)
  return mapear(resultado, (resumo) => resumo.limitarDestaques(AVALIACOES_NO_CARROSSEL))
}
