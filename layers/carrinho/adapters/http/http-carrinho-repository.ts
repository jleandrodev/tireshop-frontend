import {
  erroDeContrato,
  falha,
  type ClienteHttp,
  type ErroDoKernel,
  type Result,
} from '#layers/shared'
import { paraCarrinho } from './carrinho.mapper'
import { CarrinhoSchema, type CarrinhoDTO } from './carrinho.schema'
import type { Carrinho } from '../../domain/carrinho'
import { produtoIndisponivel, quantidadeInvalida } from '../../domain/erros'
import type { CarrinhoRepository, ErroDeCarrinho } from '../../domain/portas'

// T-0605 · REQ-06-05 (docs/api/openapi.yaml, Carrinho): a porta de saída que fala HTTP para as
// quatro operações — usa só o `ClienteHttp` (que já envia o cookie de sessão), sem guardar
// estado. Um 422 em `quantidade`/`produtoId` vira o mesmo erro específico que a aplicação já usa
// (`QuantidadeInvalida`/`ProdutoIndisponivel`), com a mensagem que a API mandou pro campo — outro
// campo, ou nenhum, fica como `ErroDeValidacao` genérico.
function paraErroDeCarrinho(erro: ErroDoKernel): ErroDeCarrinho {
  // T-1439: o carrinho é de visitante; um 401 aqui é a API fora do contrato.
  if (erro.tipo === 'NaoAutorizado') {
    return erroDeContrato('/carrinho', '', 'resposta inesperada do servidor: NaoAutorizado')
  }
  if (erro.tipo !== 'ErroDeValidacao') return erro

  const campo = erro.campos.find((c) => c.campo === 'quantidade' || c.campo === 'produtoId')
  if (campo?.campo === 'quantidade') return quantidadeInvalida('maximo', campo.mensagem)
  if (campo?.campo === 'produtoId') return produtoIndisponivel(campo.mensagem)
  return erro
}

async function processar(
  chamada: Promise<Result<CarrinhoDTO, ErroDoKernel>>,
): Promise<Result<Carrinho, ErroDeCarrinho>> {
  const resultado = await chamada
  if (!resultado.ok) return falha(paraErroDeCarrinho(resultado.erro))
  return paraCarrinho(resultado.valor)
}

export function criarHttpCarrinhoRepository(clienteHttp: ClienteHttp): CarrinhoRepository {
  return {
    obter: () => processar(clienteHttp.obter('/carrinho', { schema: CarrinhoSchema })),

    adicionar: (produtoId, quantidade) =>
      processar(
        clienteHttp.enviar(
          'POST',
          '/carrinho/itens',
          { produtoId, quantidade },
          { schema: CarrinhoSchema },
        ),
      ),

    alterar: (produtoId, quantidade) =>
      processar(
        clienteHttp.enviar(
          'PATCH',
          `/carrinho/itens/${produtoId}`,
          { quantidade },
          { schema: CarrinhoSchema },
        ),
      ),

    remover: (produtoId) =>
      processar(
        clienteHttp.enviar('DELETE', `/carrinho/itens/${produtoId}`, undefined, {
          schema: CarrinhoSchema,
        }),
      ),
  }
}
