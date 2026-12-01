import {
  erroDeContrato,
  falha,
  ok,
  type ClienteHttp,
  type Consulta,
  type ErroDoKernel,
  type Result,
} from '#layers/shared'
import { paraListaDeProdutos } from './lista-de-produtos.mapper'
import { ListaDeProdutosSchema } from './lista-de-produtos.schema'
import { paraProduto } from './produto.mapper'
import { ProdutoSchema } from './produto.schema'
import { paraProdutoResumo } from './produto-resumo.mapper'
import { ProdutosParaCompararSchema } from './produtos-para-comparar.schema'
import { RelacionadosSchema } from './relacionados.schema'
import type { CriterioDeListagem } from '../../domain/criterio-de-listagem'
import type {
  ErroDaComparacao,
  ErroDeCatalogo,
  ListaDeProdutos,
  ProdutoRepository,
} from '../../domain/portas'
import type { Produto, ProdutoNaoEncontrado } from '../../domain/produto'
import type { ProdutoResumo } from '../../domain/produto-resumo'

const ENDPOINT = 'GET /produtos'

// 404 (NaoEncontrado) e 422 (ErroDeValidacao) do ErroDoKernel não fazem sentido para `/produtos`
// (sem parâmetro de caminho), mas o ClienteHttp os admite para qualquer endpoint — mesmo padrão
// de http-navegacao-repository.ts.
function paraErroDeCatalogo(erro: ErroDoKernel, endpoint = ENDPOINT): ErroDeCatalogo {
  if (erro.tipo === 'ErroDeRede' || erro.tipo === 'ErroDeContrato') return erro
  return erroDeContrato(endpoint, '', `resposta inesperada do servidor: ${erro.tipo}`)
}

function caminhoDoProduto(id: string): string {
  return `/produtos/${encodeURIComponent(id)}`
}

// T-0904 · REQ-09-04: o critério de vitrine vira só `vitrine` e `porPagina` — sem categoria,
// facetas, ordem nem página (`GET /produtos?vitrine=ofertas&porPagina=8`, docs/api/endpoints/catalogo.md).
function paraConsulta(criterio: CriterioDeListagem): Consulta {
  if (criterio.vitrine) return { vitrine: criterio.vitrine, porPagina: criterio.porPagina }
  const consulta: Consulta = {}
  if (criterio.categoria) consulta.categoria = criterio.categoria
  for (const [chave, valores] of criterio.facetas) consulta[chave] = [...valores]
  consulta.ordem = criterio.ordem
  consulta.pagina = criterio.pagina
  consulta.porPagina = criterio.porPagina
  return consulta
}

// T-0309 · REQ-03-06, REQ-03-07 (ADR 0003): a porta de saída que fala HTTP para `listar`. 404 e
// 422 nunca chegam aqui (sem parâmetro de caminho); 5xx e falha de rede já chegam como
// `ErroDeRede` do `ClienteHttp`.
export function criarHttpProdutoRepository(clienteHttp: ClienteHttp): ProdutoRepository {
  return {
    listar: async (criterio): Promise<Result<ListaDeProdutos, ErroDeCatalogo>> => {
      const resultado = await clienteHttp.obter('/produtos', {
        consulta: paraConsulta(criterio),
        schema: ListaDeProdutosSchema,
      })
      if (!resultado.ok) return { ok: false, erro: paraErroDeCatalogo(resultado.erro) }
      return paraListaDeProdutos(resultado.valor)
    },

    // T-0410 · REQ-04-24: 404 vira `ProdutoNaoEncontrado` (a página responde 404); o resto do
    // `ErroDoKernel` segue a mesma tradução de `listar`. O código vai codificado na URL.
    obter: async (id): Promise<Result<Produto, ProdutoNaoEncontrado | ErroDeCatalogo>> => {
      const resultado = await clienteHttp.obter(caminhoDoProduto(id), { schema: ProdutoSchema })
      if (!resultado.ok) {
        if (resultado.erro.tipo === 'NaoEncontrado') {
          return falha({ tipo: 'ProdutoNaoEncontrado', id })
        }
        return falha(paraErroDeCatalogo(resultado.erro, 'GET /produtos/{id}'))
      }
      return paraProduto(resultado.valor)
    },

    // T-0410 · REQ-04-17: `{ "itens": [] }` é lista vazia, não erro.
    relacionados: async (id): Promise<Result<readonly ProdutoResumo[], ErroDeCatalogo>> => {
      const endpoint = 'GET /produtos/{id}/relacionados'
      const resultado = await clienteHttp.obter(`${caminhoDoProduto(id)}/relacionados`, {
        schema: RelacionadosSchema,
      })
      if (!resultado.ok) return falha(paraErroDeCatalogo(resultado.erro, endpoint))
      const itens: ProdutoResumo[] = []
      for (const dto of resultado.valor.itens) {
        const item = paraProdutoResumo(dto)
        if (!item.ok) return item
        itens.push(item.valor)
      }
      return ok(itens)
    },

    // T-0807 · REQ-08-17: um parâmetro só, `ids=3084,3026,4223` (com vírgula, sem repetir a chave).
    // A lista vem na ordem da API (o caso de uso reordena) e pode ter menos itens do que os
    // códigos pedidos (inexistente é omitido). 422 (fora de 2 a 4 códigos) segue como
    // `ErroDeValidacao`; o resto, a mesma tradução de `listar`.
    porIds: async (ids): Promise<Result<readonly Produto[], ErroDaComparacao>> => {
      const endpoint = 'GET /produtos/comparar'
      const resultado = await clienteHttp.obter('/produtos/comparar', {
        consulta: { ids: ids.join(',') },
        schema: ProdutosParaCompararSchema,
      })
      if (!resultado.ok) {
        if (resultado.erro.tipo === 'ErroDeValidacao') return falha(resultado.erro)
        return falha(paraErroDeCatalogo(resultado.erro, endpoint))
      }
      const produtos: Produto[] = []
      for (const dto of resultado.valor.itens) {
        const produto = paraProduto(dto)
        if (!produto.ok) return produto
        produtos.push(produto.valor)
      }
      return ok(produtos)
    },
  }
}
