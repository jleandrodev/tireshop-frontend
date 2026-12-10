import { inject, type InjectionKey } from 'vue'
import type { Result, Slug } from '#layers/shared'
import { listarOpcoesDeMedida as listarOpcoesDeMedidaCasoDeUso } from '../../application/listar-opcoes-de-medida'
import { listarProdutos as listarProdutosCasoDeUso } from '../../application/listar-produtos'
import {
  listarVeiculos as listarVeiculosCasoDeUso,
  type FiltroDeVeiculoInvalido,
} from '../../application/listar-veiculos'
import { obterCategoria as obterCategoriaCasoDeUso } from '../../application/obter-categoria'
import { criarCompararProdutos, type CompararProdutos } from '../../application/comparar-produtos'
import { criarListarCandidatos, type ListarCandidatos } from '../../application/listar-candidatos'
import { criarListarOfertas, type ListarOfertas } from '../../application/listar-ofertas'
import { criarListarRelacionados } from '../../application/listar-relacionados'
import {
  criarListarVitrineDaCategoria,
  type ListarVitrineDaCategoria,
} from '../../application/listar-vitrine-da-categoria'
import { criarObterProduto } from '../../application/obter-produto'
import {
  resolverBusca as resolverBuscaCasoDeUso,
  type SelecaoDeBusca,
} from '../../application/resolver-busca'
import type { Categoria } from '../../domain/categoria'
import type { CriterioDeListagem } from '../../domain/criterio-de-listagem'
import type { MedidaInvalida } from '../../domain/medida'
import type { OpcoesDeMedida } from '../../domain/opcoes-de-medida'
import type { FiltroDeVeiculo, OpcoesDeVeiculo } from '../../domain/opcoes-de-veiculo'
import type {
  BuscaPneuGateway,
  CategoriaNaoEncontrada,
  ComparacaoStore,
  CategoriaRepository,
  ErroDeCatalogo,
  ListaDeProdutos,
  ProdutoRepository,
} from '../../domain/portas'
import type { Produto, ProdutoNaoEncontrado } from '../../domain/produto'
import type { ProdutoResumo } from '../../domain/produto-resumo'

// T-0312 · REQ-03-07 (ADR 0002, ADR 0007): `ProdutoRepository`/`CategoriaRepository` nascem num
// lugar só (app/plugins/10.catalogo.ts) e chegam aqui por injeção — nunca por
// `criarHttpProdutoRepository`/`criarHttpCategoriaRepository` direto num composable de tela.
export const SIMBOLO_PRODUTO_REPOSITORY: InjectionKey<ProdutoRepository> =
  Symbol('produtoRepository')
export const SIMBOLO_CATEGORIA_REPOSITORY: InjectionKey<CategoriaRepository> =
  Symbol('categoriaRepository')
// T-0507 · REQ-05-08, REQ-05-12, REQ-05-13: mesmo padrão dos dois de cima — `BuscaPneuGateway`
// só nasce em `app/plugins/10.catalogo.ts`. Diferente dos outros dois, a falta dele só lança na
// hora de chamar `listarOpcoesDeMedida`/`listarVeiculos` (não na entrada de `useCatalogo()`):
// assim uma tela que só usa produto/categoria (todo o módulo 03) continua sem precisar fornecer
// um `BuscaPneuGateway` de prova.
export const SIMBOLO_BUSCA_PNEU_GATEWAY: InjectionKey<BuscaPneuGateway> = Symbol('buscaPneuGateway')
// T-0810 · REQ-08-02: a sessão do navegador que guarda a escolha do Comparar, também só de
// `app/plugins/10.catalogo.ts`. Quem a usa é `useComparacao` (não `useCatalogo`).
export const SIMBOLO_COMPARACAO_STORE: InjectionKey<ComparacaoStore> = Symbol('comparacaoStore')

export function useCatalogo(): {
  listarProdutos: (criterio: CriterioDeListagem) => Promise<Result<ListaDeProdutos, ErroDeCatalogo>>
  obterCategoria: (
    slug: Slug,
  ) => Promise<Result<Categoria, CategoriaNaoEncontrada | ErroDeCatalogo>>
  listarOpcoesDeMedida: () => Promise<Result<OpcoesDeMedida, ErroDeCatalogo>>
  listarVeiculos: (
    filtro?: FiltroDeVeiculo,
  ) => Promise<Result<OpcoesDeVeiculo, ErroDeCatalogo | FiltroDeVeiculoInvalido>>
  resolverBusca: (
    selecao: SelecaoDeBusca,
    opcoes?: OpcoesDeMedida,
  ) => Result<string, MedidaInvalida>
  obterProduto: (id: string) => Promise<Result<Produto, ProdutoNaoEncontrado | ErroDeCatalogo>>
  listarRelacionados: (id: string) => Promise<Result<readonly ProdutoResumo[], ErroDeCatalogo>>
  compararProdutos: CompararProdutos
  listarCandidatos: ListarCandidatos
  listarOfertas: ListarOfertas
  listarVitrineDaCategoria: ListarVitrineDaCategoria
} {
  const produtoRepository = inject(SIMBOLO_PRODUTO_REPOSITORY)
  const categoriaRepository = inject(SIMBOLO_CATEGORIA_REPOSITORY)
  const buscaPneuGateway = inject(SIMBOLO_BUSCA_PNEU_GATEWAY)
  if (!produtoRepository || !categoriaRepository) {
    throw new Error(
      'useCatalogo: nenhum ProdutoRepository/CategoriaRepository foi fornecido (ver app/plugins/10.catalogo.ts)',
    )
  }

  function gatewayDeBuscaOuFalha(): BuscaPneuGateway {
    if (!buscaPneuGateway) {
      throw new Error(
        'useCatalogo: nenhum BuscaPneuGateway foi fornecido (ver app/plugins/10.catalogo.ts)',
      )
    }
    return buscaPneuGateway
  }

  return {
    listarProdutos: (criterio) => listarProdutosCasoDeUso(produtoRepository, criterio),
    obterCategoria: (slug) => obterCategoriaCasoDeUso(categoriaRepository, slug),
    listarOpcoesDeMedida: () => listarOpcoesDeMedidaCasoDeUso(gatewayDeBuscaOuFalha()),
    listarVeiculos: (filtro) => listarVeiculosCasoDeUso(gatewayDeBuscaOuFalha(), filtro),
    resolverBusca: (selecao, opcoes) => resolverBuscaCasoDeUso(selecao, opcoes),
    // T-0416 · REQ-04-17, REQ-04-24: os casos de uso da página de produto, pela mesma porta.
    obterProduto: criarObterProduto(produtoRepository),
    listarRelacionados: criarListarRelacionados(produtoRepository),
    // T-0810 · REQ-08-01, REQ-08-03, REQ-08-17: os casos de uso do Comparar, pela mesma porta.
    compararProdutos: criarCompararProdutos(produtoRepository),
    listarCandidatos: criarListarCandidatos(produtoRepository),
    // T-0906 · REQ-09-04: a vitrine "Ofertas da semana" da Home, pela mesma porta.
    listarOfertas: criarListarOfertas(produtoRepository),
    // T-2107 · REQ-21-07: as vitrines das landing pages, pela mesma porta.
    listarVitrineDaCategoria: criarListarVitrineDaCategoria(produtoRepository),
  }
}
