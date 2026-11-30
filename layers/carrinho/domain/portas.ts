import type {
  ErroDeContrato,
  ErroDeRede,
  ErroDeValidacao,
  NaoEncontrado,
  Result,
} from '#layers/shared'
import type { Carrinho } from './carrinho'

// T-0602 · REQ-06-05 (docs/domain/carrinho.md): a porta de saída do contexto — toda operação
// devolve o carrinho inteiro, mesmo padrão de `ErroDeCatalogo` (Catálogo, T-0306). A sessão é do
// backend (por cookie); por isso nenhum método recebe identificador de sessão.
// T-0603: cresce com `ErroDeValidacao` (422 do servidor) e `NaoEncontrado` (produto que não está
// no carrinho) — vale pros quatro métodos, não só `alterar`/`remover`, pra manter um `Result` só
// no falso de teste (que guarda uma resposta programada, compartilhada entre os métodos).
export type ErroDeCarrinho = ErroDeRede | ErroDeContrato | ErroDeValidacao | NaoEncontrado

export type CarrinhoRepository = {
  obter: () => Promise<Result<Carrinho, ErroDeCarrinho>>
  adicionar: (produtoId: string, quantidade: number) => Promise<Result<Carrinho, ErroDeCarrinho>>
  alterar: (produtoId: string, quantidade: number) => Promise<Result<Carrinho, ErroDeCarrinho>>
  remover: (produtoId: string) => Promise<Result<Carrinho, ErroDeCarrinho>>
}
