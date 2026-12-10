// T-1311 · REQ-13-12, CA-13-11 (ADR 0004): o inventário do contrato. Liga cada uma das 24
// operações do docs/api/openapi.yaml ao schema Zod do adaptador, às fixtures (de resposta e de
// requisição) e à rota de mock — e diz como chamar a lógica pura da rota, sem Nitro e sem servidor.
// `adaptadores.spec.ts` confere que nada fica de fora: operação nova no OpenAPI, schema novo em
// `layers/*/adapters/http/` ou rota nova em `server/api/mock/` sem entrada aqui reprova.
//
// Os schemas e as rotas são importados por caminho relativo, como em server/api/mock/*.spec.ts.
import type { z } from 'zod'
import type { PedidoDaRota } from '../../server/utils/mock-conta-rota'
import {
  ArtigoSchema,
  AutoresSchema,
  AutorSchema,
  AvaliacoesDoArtigoSchema,
  CategoriaDoBlogSchema,
  CategoriasDoBlogSchema,
  ConfirmacaoDaAvaliacaoSchema,
  EnvioDeAvaliacaoSchema,
  PaginaDeArtigosSchema,
  PaginaDoBlogSchema,
  SitemapDoBlogSchema,
} from '../../layers/blog/adapters/http/blog.schema'
import { responderPaginaDoBlog } from '../../server/api/mock/blog.get'
import { responderArtigosDoBlog } from '../../server/api/mock/blog/artigos.get'
import { responderArtigoDoBlog } from '../../server/api/mock/blog/artigos/[slug].get'
import { responderAvaliacoesDoArtigo } from '../../server/api/mock/blog/artigos/[slug]/avaliacoes.get'
import { responderEnvioDeAvaliacao } from '../../server/api/mock/blog/artigos/[slug]/avaliacoes.post'
import { responderAutoresDoBlog } from '../../server/api/mock/blog/autores.get'
import { responderAutorDoBlog } from '../../server/api/mock/blog/autores/[slug].get'
import { responderCategoriasDoBlog } from '../../server/api/mock/blog/categorias.get'
import { responderCategoriaDoBlog } from '../../server/api/mock/blog/categorias/[slug].get'
import { responderSitemapDoBlog } from '../../server/api/mock/blog/sitemap.get'
import {
  FatiaDeAvaliacoesSchema,
  ResumoDeAvaliacoesSchema,
} from '../../layers/avaliacoes/adapters/http/avaliacoes.schema'
import { CarrinhoSchema } from '../../layers/carrinho/adapters/http/carrinho.schema'
import {
  OpcoesDeMedidaSchema,
  OpcoesDeVeiculoSchema,
} from '../../layers/catalogo/adapters/http/busca.schema'
import { CategoriaSchema } from '../../layers/catalogo/adapters/http/categoria.schema'
import { ListaDeProdutosSchema } from '../../layers/catalogo/adapters/http/lista-de-produtos.schema'
import { ProdutoResumoSchema } from '../../layers/catalogo/adapters/http/produto-resumo.schema'
import { ProdutoSchema } from '../../layers/catalogo/adapters/http/produto.schema'
import { ProdutosParaCompararSchema } from '../../layers/catalogo/adapters/http/produtos-para-comparar.schema'
import { RelacionadosSchema } from '../../layers/catalogo/adapters/http/relacionados.schema'
import { BlocoDeTextoSchema } from '../../layers/conteudo/adapters/http/bloco-de-texto.schema'
import { InstitucionalSchema } from '../../layers/conteudo/adapters/http/institucional.schema'
import { NavegacaoSchema } from '../../layers/conteudo/adapters/http/navegacao.schema'
import { PaginaEmBlocosSchema } from '../../layers/conteudo/adapters/http/pagina-em-blocos.schema'
import { PaginaInicialSchema } from '../../layers/conteudo/adapters/http/pagina-inicial.schema'
import {
  ListaDePoliticasSchema,
  PoliticaSchema,
} from '../../layers/conteudo/adapters/http/politica.schema'
import {
  PedidoDeSimulacaoSchema,
  SimulacaoDeFreteSchema,
} from '../../layers/entrega/adapters/http/frete.schema'
import { HubDeLojasSchema } from '../../layers/lojas/adapters/http/hub-de-lojas.schema'
import { LojaResumoSchema } from '../../layers/lojas/adapters/http/loja-resumo.schema'
import { LojaSchema } from '../../layers/lojas/adapters/http/loja.schema'
import { PedidoDeAvisoSchema } from '../../layers/relacionamento/adapters/http/avise-me.schema'
import {
  ConfirmacaoSchema,
  InscricaoNewsletterSchema,
} from '../../layers/relacionamento/adapters/http/newsletter.schema'
import { ProblemaSchema } from '../../layers/shared/adapters/http/problema.schema'
import { responderResumoDaLoja } from '../../server/api/mock/avaliacoes/resumo.get'
import { responderMedidas } from '../../server/api/mock/busca/medidas.get'
import { responderVeiculos } from '../../server/api/mock/busca/veiculos.get'
import { responderObterCarrinho } from '../../server/api/mock/carrinho.get'
import { responderAdicionarItem } from '../../server/api/mock/carrinho/itens.post'
import { responderRemoverItem } from '../../server/api/mock/carrinho/itens/[id].delete'
import { responderAlterarItem } from '../../server/api/mock/carrinho/itens/[id].patch'
import { responderCategoria } from '../../server/api/mock/categorias/[slug].get'
import { responderSimulacao } from '../../server/api/mock/frete/simulacoes.post'
import { responderHome } from '../../server/api/mock/home.get'
import { responderInstitucional } from '../../server/api/mock/institucional.get'
import { responderHubDeLojas } from '../../server/api/mock/lojas.get'
import { responderLoja } from '../../server/api/mock/lojas/[slug].get'
import { responderNavegacao } from '../../server/api/mock/navegacao.get'
import { responderNewsletter } from '../../server/api/mock/newsletter.post'
import { responderPagina } from '../../server/api/mock/paginas/[slug].get'
import {
  lerPoliticasBase,
  responderPolitica,
  responderPoliticas,
} from '../../server/api/mock/politicas.get'
import { responderProdutos } from '../../server/api/mock/produtos.get'
import { responderProduto } from '../../server/api/mock/produtos/[id].get'
import { responderAvaliacoesDoProduto } from '../../server/api/mock/produtos/[id]/avaliacoes/index.get'
import { responderResumoDoProduto } from '../../server/api/mock/produtos/[id]/avaliacoes/resumo.get'
import { responderAviso } from '../../server/api/mock/produtos/[id]/avise-me.post'
import { responderRelacionados } from '../../server/api/mock/produtos/[id]/relacionados.get'
import { responderComparar } from '../../server/api/mock/produtos/comparar.get'
import {
  AtualizacaoDePerfilSchema,
  CadastroSchema,
  ConfirmacaoDaContaSchema,
  CredenciaisSchema,
  DadosDoEnderecoSchema,
  ListaDeEnderecosSchema,
  ListaDePedidosSchema,
  PedidoSchema,
  PerfilSchema,
  RecuperarSenhaSchema,
  SessaoSchema,
  TrocaDeSenhaSchema,
} from '../../layers/conta/adapters/http/conta.schema'
import {
  ConfirmacaoDoContatoSchema,
  MensagemDeContatoSchema,
} from '../../layers/relacionamento/adapters/http/contato.schema'
import { responderCadastro } from '../../server/api/mock/conta/cadastro.post'
import { responderEnderecos } from '../../server/api/mock/conta/enderecos.get'
import { responderCriarEndereco } from '../../server/api/mock/conta/enderecos.post'
import { responderRemoverEndereco } from '../../server/api/mock/conta/enderecos/[id].delete'
import { responderAlterarEndereco } from '../../server/api/mock/conta/enderecos/[id].put'
import { responderPedidos } from '../../server/api/mock/conta/pedidos.get'
import { responderPedido } from '../../server/api/mock/conta/pedidos/[numero].get'
import { responderPerfil } from '../../server/api/mock/conta/perfil.get'
import { responderAlterarPerfil } from '../../server/api/mock/conta/perfil.put'
import { responderRecuperarSenha } from '../../server/api/mock/conta/recuperar-senha.post'
import { responderAlterarSenha } from '../../server/api/mock/conta/senha.put'
import { responderSair } from '../../server/api/mock/conta/sessao.delete'
import { responderSessao } from '../../server/api/mock/conta/sessao.get'
import { responderEntrar } from '../../server/api/mock/conta/sessao.post'
import { responderContato } from '../../server/api/mock/contato.post'
import type { BaseDaConta } from '../../server/utils/mock-conta'
import { lerFixture } from './_validador'

/** O que toda lógica pura de rota devolve: `tipo: 'ok'` é a resposta 2xx. */
export type RespostaDoMock = { tipo: string; corpo?: unknown }

export type SchemaDoAdaptador = {
  /** Caminho a partir da raiz, `layers/<contexto>/adapters/http/<nome>.schema.ts`. */
  arquivo: string
  schema: z.ZodType
}

export type EntradaDoInventario = {
  operationId: string
  /** `METODO /caminho`, como no OpenAPI. */
  operacao: string
  resposta: SchemaDoAdaptador
  /** Schema Zod do corpo enviado, quando o adaptador declara um. */
  requisicao?: SchemaDoAdaptador
  /** Fixtures das respostas 2xx (as de erro ficam em `FIXTURES_DE_ERRO`). */
  fixturesDeResposta: readonly string[]
  /** Fixtures `*.requisicao.json` do corpo. */
  fixturesDeRequisicao: readonly string[]
  /** Caminho a partir da raiz, `server/api/mock/...`. */
  rotaDeMock: string
  /** Chama a lógica pura exportada pela rota, com o caminho feliz. */
  chamarMock: () => Promise<RespostaDoMock>
}

const BASE = '/api/mock'

const blog = 'layers/blog/adapters/http/blog.schema.ts'

const conteudo = (nome: string) => `layers/conteudo/adapters/http/${nome}.schema.ts`
const catalogo = (nome: string) => `layers/catalogo/adapters/http/${nome}.schema.ts`
const avaliacoes = 'layers/avaliacoes/adapters/http/avaliacoes.schema.ts'
const lojas = (nome: string) => `layers/lojas/adapters/http/${nome}.schema.ts`
const carrinho = 'layers/carrinho/adapters/http/carrinho.schema.ts'
const newsletter = 'layers/relacionamento/adapters/http/newsletter.schema.ts'
const contato = 'layers/relacionamento/adapters/http/contato.schema.ts'

function pedidoDaConta(extra: Partial<PedidoDaRota> = {}): PedidoDaRota {
  return {
    query: {},
    instancia: `${BASE}/conta`,
    sessaoId: undefined,
    base: lerFixture('_base/conta.json') as BaseDaConta,
    ...extra,
  }
}

/** Entra com a conta de demonstração e devolve o pedido já com a sessão. */
async function pedidoLogado(extra: Partial<PedidoDaRota> = {}): Promise<PedidoDaRota> {
  const entrada = await responderEntrar(
    pedidoDaConta({ corpo: lerFixture('conta-credenciais.requisicao.json') }),
  )
  if (entrada.tipo !== 'ok') throw new Error(`não consegui entrar: ${entrada.tipo}`)
  return pedidoDaConta({ sessaoId: entrada.sessao!, ...extra })
}

function operacaoDaConta(
  operationId: string,
  operacao: string,
  schema: z.ZodType,
  opcoes: {
    fixtures: readonly string[]
    corpo?: readonly [z.ZodType, string]
    rota: string
    chamar: () => Promise<RespostaDoMock>
  },
) {
  const arquivo = 'layers/conta/adapters/http/conta.schema.ts'
  return {
    operationId,
    operacao,
    resposta: { arquivo, schema },
    ...(opcoes.corpo ? { requisicao: { arquivo, schema: opcoes.corpo[0] } } : {}),
    fixturesDeResposta: [...opcoes.fixtures],
    fixturesDeRequisicao: opcoes.corpo ? [opcoes.corpo[1]] : [],
    rotaDeMock: `server/api/mock/conta/${opcoes.rota}.ts`,
    chamarMock: opcoes.chamar,
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- dados do mock, tipados pela rota
type Json = any

function base(nome: string): Json {
  return lerFixture(`_base/${nome}.json`)
}

/** Cria uma sessão do carrinho com o produto 3084 e devolve o id dela. */
async function sessaoComItem(): Promise<string> {
  const resultado = await responderAdicionarItem({
    query: {},
    instancia: `${BASE}/carrinho/itens`,
    sessaoId: undefined,
    corpo: lerFixture('carrinho-item.requisicao.json'),
    produtos: base('produtos'),
  })
  if (resultado.tipo !== 'ok') throw new Error(`não consegui montar o carrinho: ${resultado.tipo}`)
  return resultado.sessaoId
}

async function avaliacoesDoMock() {
  return {
    produtos: base('produtos'),
    resumoDo3084: lerFixture('produto-3084-avaliacoes-resumo.json'),
    listaDo3084: lerFixture('produto-3084-avaliacoes.json'),
  }
}

export const INVENTARIO: readonly EntradaDoInventario[] = [
  // ------------------------------------------------------------------ Blog
  {
    operationId: 'obterPaginaDoBlog',
    operacao: 'GET /blog',
    resposta: { arquivo: blog, schema: PaginaDoBlogSchema },
    fixturesDeResposta: ['blog.json'],
    fixturesDeRequisicao: [],
    rotaDeMock: 'server/api/mock/blog.get.ts',
    chamarMock: () => responderPaginaDoBlog({ query: {}, instancia: `${BASE}/blog` }),
  },
  {
    operationId: 'listarArtigosDoBlog',
    operacao: 'GET /blog/artigos',
    resposta: { arquivo: blog, schema: PaginaDeArtigosSchema },
    // T-2002: o segundo exemplo é a busca (`?busca=calibragem`, proposta P3).
    fixturesDeResposta: ['blog-artigos.json', 'blog-artigos-busca.json'],
    fixturesDeRequisicao: [],
    rotaDeMock: 'server/api/mock/blog/artigos.get.ts',
    chamarMock: () => responderArtigosDoBlog({ query: {}, instancia: `${BASE}/blog/artigos` }),
  },
  {
    operationId: 'obterArtigoDoBlog',
    operacao: 'GET /blog/artigos/{slug}',
    resposta: { arquivo: blog, schema: ArtigoSchema },
    fixturesDeResposta: ['blog-artigo.json'],
    fixturesDeRequisicao: [],
    rotaDeMock: 'server/api/mock/blog/artigos/[slug].get.ts',
    chamarMock: () =>
      responderArtigoDoBlog({
        query: {},
        instancia: `${BASE}/blog/artigos/pneu-ressecado`,
        slug: 'pneu-ressecado',
      }),
  },
  {
    operationId: 'listarAvaliacoesDoArtigo',
    operacao: 'GET /blog/artigos/{slug}/avaliacoes',
    resposta: { arquivo: blog, schema: AvaliacoesDoArtigoSchema },
    fixturesDeResposta: ['blog-avaliacoes.json'],
    fixturesDeRequisicao: [],
    rotaDeMock: 'server/api/mock/blog/artigos/[slug]/avaliacoes.get.ts',
    chamarMock: () =>
      responderAvaliacoesDoArtigo({
        query: {},
        instancia: `${BASE}/blog/artigos/pneu-ressecado/avaliacoes`,
        slug: 'pneu-ressecado',
      }),
  },
  {
    operationId: 'avaliarArtigo',
    operacao: 'POST /blog/artigos/{slug}/avaliacoes',
    resposta: { arquivo: blog, schema: ConfirmacaoDaAvaliacaoSchema },
    requisicao: { arquivo: blog, schema: EnvioDeAvaliacaoSchema },
    fixturesDeResposta: ['blog-avaliacao.json'],
    fixturesDeRequisicao: ['blog-avaliacao.requisicao.json'],
    rotaDeMock: 'server/api/mock/blog/artigos/[slug]/avaliacoes.post.ts',
    chamarMock: () =>
      responderEnvioDeAvaliacao({
        query: {},
        instancia: `${BASE}/blog/artigos/pneu-ressecado/avaliacoes`,
        slug: 'pneu-ressecado',
        corpo: lerFixture('blog-avaliacao.requisicao.json'),
      }),
  },
  {
    operationId: 'listarCategoriasDoBlog',
    operacao: 'GET /blog/categorias',
    resposta: { arquivo: blog, schema: CategoriasDoBlogSchema },
    fixturesDeResposta: ['blog-categorias.json'],
    fixturesDeRequisicao: [],
    rotaDeMock: 'server/api/mock/blog/categorias.get.ts',
    chamarMock: () =>
      responderCategoriasDoBlog({ query: {}, instancia: `${BASE}/blog/categorias` }),
  },
  {
    operationId: 'obterCategoriaDoBlog',
    operacao: 'GET /blog/categorias/{slug}',
    resposta: { arquivo: blog, schema: CategoriaDoBlogSchema },
    fixturesDeResposta: ['blog-categoria.json'],
    fixturesDeRequisicao: [],
    rotaDeMock: 'server/api/mock/blog/categorias/[slug].get.ts',
    chamarMock: () =>
      responderCategoriaDoBlog({
        query: {},
        instancia: `${BASE}/blog/categorias/pneus`,
        slug: 'pneus',
      }),
  },
  {
    operationId: 'listarAutoresDoBlog',
    operacao: 'GET /blog/autores',
    resposta: { arquivo: blog, schema: AutoresSchema },
    fixturesDeResposta: ['blog-autores.json'],
    fixturesDeRequisicao: [],
    rotaDeMock: 'server/api/mock/blog/autores.get.ts',
    chamarMock: () => responderAutoresDoBlog({ query: {}, instancia: `${BASE}/blog/autores` }),
  },
  {
    operationId: 'obterAutorDoBlog',
    operacao: 'GET /blog/autores/{slug}',
    resposta: { arquivo: blog, schema: AutorSchema },
    fixturesDeResposta: ['blog-autor.json'],
    fixturesDeRequisicao: [],
    rotaDeMock: 'server/api/mock/blog/autores/[slug].get.ts',
    chamarMock: () =>
      responderAutorDoBlog({
        query: {},
        instancia: `${BASE}/blog/autores/tireshop`,
        slug: 'tireshop',
      }),
  },
  {
    operationId: 'obterSitemapDoBlog',
    operacao: 'GET /blog/sitemap',
    resposta: { arquivo: blog, schema: SitemapDoBlogSchema },
    fixturesDeResposta: ['blog-sitemap.json'],
    fixturesDeRequisicao: [],
    rotaDeMock: 'server/api/mock/blog/sitemap.get.ts',
    chamarMock: () => responderSitemapDoBlog({ query: {}, instancia: `${BASE}/blog/sitemap` }),
  },
  // ------------------------------------------------------------------ Conteúdo
  {
    operationId: 'obterNavegacao',
    operacao: 'GET /navegacao',
    resposta: { arquivo: conteudo('navegacao'), schema: NavegacaoSchema },
    fixturesDeResposta: ['navegacao.json'],
    fixturesDeRequisicao: [],
    rotaDeMock: 'server/api/mock/navegacao.get.ts',
    chamarMock: () => responderNavegacao({ query: {}, instancia: `${BASE}/navegacao` }),
  },
  {
    operationId: 'obterPaginaInicial',
    operacao: 'GET /home',
    resposta: { arquivo: conteudo('pagina-inicial'), schema: PaginaInicialSchema },
    fixturesDeResposta: ['home.json'],
    fixturesDeRequisicao: [],
    rotaDeMock: 'server/api/mock/home.get.ts',
    chamarMock: () => responderHome({ query: {}, instancia: `${BASE}/home` }),
  },
  {
    operationId: 'listarPoliticas',
    operacao: 'GET /politicas',
    resposta: { arquivo: conteudo('politica'), schema: ListaDePoliticasSchema },
    fixturesDeResposta: ['politicas.json'],
    fixturesDeRequisicao: [],
    rotaDeMock: 'server/api/mock/politicas.get.ts',
    chamarMock: async () =>
      responderPoliticas({
        query: {},
        instancia: `${BASE}/politicas`,
        politicas: await lerPoliticasBase(),
      }),
  },
  {
    operationId: 'obterPolitica',
    operacao: 'GET /politicas/{slug}',
    resposta: { arquivo: conteudo('politica'), schema: PoliticaSchema },
    fixturesDeResposta: ['politica-trocas-e-devolucoes.json', 'politica-perguntas-frequentes.json'],
    fixturesDeRequisicao: [],
    rotaDeMock: 'server/api/mock/politicas/[slug].get.ts',
    chamarMock: async () =>
      responderPolitica({
        query: {},
        instancia: `${BASE}/politicas/trocas-e-devolucoes`,
        slug: 'trocas-e-devolucoes',
        politicas: await lerPoliticasBase(),
      }),
  },
  {
    operationId: 'obterInstitucional',
    operacao: 'GET /institucional',
    resposta: { arquivo: conteudo('institucional'), schema: InstitucionalSchema },
    fixturesDeResposta: ['institucional.json'],
    fixturesDeRequisicao: [],
    rotaDeMock: 'server/api/mock/institucional.get.ts',
    chamarMock: () => responderInstitucional({ query: {}, instancia: `${BASE}/institucional` }),
  },
  // T-2106 · REQ-21-04: a landing page em blocos (proposta P5 ao backend).
  {
    operationId: 'obterPagina',
    operacao: 'GET /paginas/{slug}',
    resposta: { arquivo: conteudo('pagina-em-blocos'), schema: PaginaEmBlocosSchema },
    fixturesDeResposta: ['pagina-modelo.json'],
    fixturesDeRequisicao: [],
    rotaDeMock: 'server/api/mock/paginas/[slug].get.ts',
    chamarMock: () =>
      responderPagina({ query: {}, instancia: `${BASE}/paginas/modelo`, slug: 'modelo' }),
  },

  // ------------------------------------------------------------------ Catálogo
  {
    operationId: 'obterCategoria',
    operacao: 'GET /categorias/{slug}',
    resposta: { arquivo: catalogo('categoria'), schema: CategoriaSchema },
    fixturesDeResposta: [
      'categoria-pneus-para-carros.json',
      'categoria-carros-aro-17.json',
      'categoria-225-45-r17.json',
      'categoria-hankook.json',
    ],
    fixturesDeRequisicao: [],
    rotaDeMock: 'server/api/mock/categorias/[slug].get.ts',
    chamarMock: () =>
      responderCategoria({
        query: {},
        instancia: `${BASE}/categorias/carros-aro-17`,
        slug: 'carros-aro-17',
        categorias: base('categorias'),
      }),
  },
  {
    operationId: 'listarProdutos',
    operacao: 'GET /produtos',
    resposta: { arquivo: catalogo('lista-de-produtos'), schema: ListaDeProdutosSchema },
    fixturesDeResposta: [
      'produtos-lista.json',
      'produtos-lista-pagina-3.json',
      'produtos-lista-medida-225-45-r17.json',
      'produtos-lista-vazia.json',
      'produtos-vitrine-ofertas.json',
      'produtos-lista-filtros-combinados.json',
    ],
    fixturesDeRequisicao: [],
    rotaDeMock: 'server/api/mock/produtos.get.ts',
    chamarMock: () =>
      responderProdutos({
        query: { categoria: 'pneus-para-carros' },
        instancia: `${BASE}/produtos`,
        produtos: base('produtos'),
        categorias: base('categorias'),
      }),
  },
  {
    operationId: 'compararProdutos',
    operacao: 'GET /produtos/comparar',
    resposta: { arquivo: catalogo('produtos-para-comparar'), schema: ProdutosParaCompararSchema },
    fixturesDeResposta: ['produtos-comparar.json'],
    fixturesDeRequisicao: [],
    rotaDeMock: 'server/api/mock/produtos/comparar.get.ts',
    chamarMock: () =>
      responderComparar({
        query: { ids: '3084,3016' },
        instancia: `${BASE}/produtos/comparar`,
        produtos: base('produtos'),
      }),
  },
  {
    operationId: 'obterProduto',
    operacao: 'GET /produtos/{id}',
    resposta: { arquivo: catalogo('produto'), schema: ProdutoSchema },
    fixturesDeResposta: [
      'produto-3084.json',
      'produto-3016-com-360.json',
      'produto-4360-sem-estoque.json',
    ],
    fixturesDeRequisicao: [],
    rotaDeMock: 'server/api/mock/produtos/[id].get.ts',
    chamarMock: () =>
      responderProduto({
        query: {},
        instancia: `${BASE}/produtos/3084`,
        id: '3084',
        produtos: base('produtos'),
      }),
  },
  {
    operationId: 'listarRelacionados',
    operacao: 'GET /produtos/{id}/relacionados',
    resposta: { arquivo: catalogo('relacionados'), schema: RelacionadosSchema },
    fixturesDeResposta: ['produto-3084-relacionados.json'],
    fixturesDeRequisicao: [],
    rotaDeMock: 'server/api/mock/produtos/[id]/relacionados.get.ts',
    chamarMock: () =>
      responderRelacionados({
        query: {},
        instancia: `${BASE}/produtos/3084/relacionados`,
        id: '3084',
        produtos: base('produtos'),
      }),
  },
  {
    operationId: 'listarOpcoesDeMedida',
    operacao: 'GET /busca/medidas',
    resposta: { arquivo: catalogo('busca'), schema: OpcoesDeMedidaSchema },
    fixturesDeResposta: ['busca-medidas.json'],
    fixturesDeRequisicao: [],
    rotaDeMock: 'server/api/mock/busca/medidas.get.ts',
    chamarMock: () => responderMedidas({ query: {}, instancia: `${BASE}/busca/medidas` }),
  },
  {
    operationId: 'listarVeiculos',
    operacao: 'GET /busca/veiculos',
    resposta: { arquivo: catalogo('busca'), schema: OpcoesDeVeiculoSchema },
    fixturesDeResposta: ['busca-veiculos.json'],
    fixturesDeRequisicao: [],
    rotaDeMock: 'server/api/mock/busca/veiculos.get.ts',
    chamarMock: () => responderVeiculos({ query: {}, instancia: `${BASE}/busca/veiculos` }),
  },

  // ------------------------------------------------------------------ Entrega
  {
    operationId: 'simularFrete',
    operacao: 'POST /frete/simulacoes',
    resposta: {
      arquivo: 'layers/entrega/adapters/http/frete.schema.ts',
      schema: SimulacaoDeFreteSchema,
    },
    requisicao: {
      arquivo: 'layers/entrega/adapters/http/frete.schema.ts',
      schema: PedidoDeSimulacaoSchema,
    },
    fixturesDeResposta: ['frete-simulacao.json'],
    fixturesDeRequisicao: ['frete-simulacao.requisicao.json'],
    rotaDeMock: 'server/api/mock/frete/simulacoes.post.ts',
    chamarMock: () =>
      responderSimulacao({
        query: {},
        instancia: `${BASE}/frete/simulacoes`,
        corpo: lerFixture('frete-simulacao.requisicao.json'),
        produtos: base('produtos'),
      }),
  },

  // ------------------------------------------------------------------ Avaliações
  {
    operationId: 'obterResumoDaLoja',
    operacao: 'GET /avaliacoes/resumo',
    resposta: { arquivo: avaliacoes, schema: ResumoDeAvaliacoesSchema },
    fixturesDeResposta: ['avaliacoes-resumo.json'],
    fixturesDeRequisicao: [],
    rotaDeMock: 'server/api/mock/avaliacoes/resumo.get.ts',
    chamarMock: () => responderResumoDaLoja({ query: {}, instancia: `${BASE}/avaliacoes/resumo` }),
  },
  {
    operationId: 'obterResumoDoProduto',
    operacao: 'GET /produtos/{id}/avaliacoes/resumo',
    resposta: { arquivo: avaliacoes, schema: ResumoDeAvaliacoesSchema },
    fixturesDeResposta: ['produto-3084-avaliacoes-resumo.json'],
    fixturesDeRequisicao: [],
    rotaDeMock: 'server/api/mock/produtos/[id]/avaliacoes/resumo.get.ts',
    chamarMock: async () =>
      responderResumoDoProduto({
        query: {},
        instancia: `${BASE}/produtos/3084/avaliacoes/resumo`,
        id: '3084',
        ...(await avaliacoesDoMock()),
      }),
  },
  {
    operationId: 'listarAvaliacoesDoProduto',
    operacao: 'GET /produtos/{id}/avaliacoes',
    resposta: { arquivo: avaliacoes, schema: FatiaDeAvaliacoesSchema },
    fixturesDeResposta: ['produto-3084-avaliacoes.json'],
    fixturesDeRequisicao: [],
    rotaDeMock: 'server/api/mock/produtos/[id]/avaliacoes/index.get.ts',
    chamarMock: async () =>
      responderAvaliacoesDoProduto({
        query: {},
        instancia: `${BASE}/produtos/3084/avaliacoes`,
        id: '3084',
        ...(await avaliacoesDoMock()),
      }),
  },

  // ------------------------------------------------------------------ Lojas
  {
    operationId: 'listarLojas',
    operacao: 'GET /lojas',
    resposta: { arquivo: lojas('hub-de-lojas'), schema: HubDeLojasSchema },
    fixturesDeResposta: ['lojas.json'],
    fixturesDeRequisicao: [],
    rotaDeMock: 'server/api/mock/lojas.get.ts',
    chamarMock: () => responderHubDeLojas({ query: {}, instancia: `${BASE}/lojas` }),
  },
  {
    operationId: 'obterLoja',
    operacao: 'GET /lojas/{slug}',
    resposta: { arquivo: lojas('loja'), schema: LojaSchema },
    fixturesDeResposta: [
      'loja-curitiba.json',
      'loja-novo-hamburgo.json',
      'loja-curitiba-sem-banners.json',
    ],
    fixturesDeRequisicao: [],
    rotaDeMock: 'server/api/mock/lojas/[slug].get.ts',
    chamarMock: () =>
      responderLoja({
        query: {},
        instancia: `${BASE}/lojas/curitiba`,
        slug: 'curitiba',
        lojas: base('lojas'),
        lojaSemBanners: async () => lerFixture('loja-curitiba-sem-banners.json'),
      }),
  },

  // ------------------------------------------------------------------ Carrinho
  {
    operationId: 'obterCarrinho',
    operacao: 'GET /carrinho',
    resposta: { arquivo: carrinho, schema: CarrinhoSchema },
    fixturesDeResposta: ['carrinho.json', 'carrinho-vazio.json'],
    fixturesDeRequisicao: [],
    rotaDeMock: 'server/api/mock/carrinho.get.ts',
    chamarMock: async () =>
      responderObterCarrinho({
        query: {},
        instancia: `${BASE}/carrinho`,
        sessaoId: await sessaoComItem(),
        produtos: base('produtos'),
      }),
  },
  {
    operationId: 'adicionarAoCarrinho',
    operacao: 'POST /carrinho/itens',
    resposta: { arquivo: carrinho, schema: CarrinhoSchema },
    fixturesDeResposta: ['carrinho.json'],
    fixturesDeRequisicao: ['carrinho-item.requisicao.json'],
    rotaDeMock: 'server/api/mock/carrinho/itens.post.ts',
    chamarMock: () =>
      responderAdicionarItem({
        query: {},
        instancia: `${BASE}/carrinho/itens`,
        sessaoId: undefined,
        corpo: lerFixture('carrinho-item.requisicao.json'),
        produtos: base('produtos'),
      }),
  },
  {
    operationId: 'alterarQuantidade',
    operacao: 'PATCH /carrinho/itens/{id}',
    resposta: { arquivo: carrinho, schema: CarrinhoSchema },
    fixturesDeResposta: [],
    fixturesDeRequisicao: [],
    rotaDeMock: 'server/api/mock/carrinho/itens/[id].patch.ts',
    chamarMock: async () =>
      responderAlterarItem({
        query: {},
        instancia: `${BASE}/carrinho/itens/3084`,
        sessaoId: await sessaoComItem(),
        produtoId: '3084',
        corpo: { quantidade: 3 },
        produtos: base('produtos'),
      }),
  },
  {
    operationId: 'removerDoCarrinho',
    operacao: 'DELETE /carrinho/itens/{id}',
    resposta: { arquivo: carrinho, schema: CarrinhoSchema },
    fixturesDeResposta: ['carrinho-vazio.json'],
    fixturesDeRequisicao: [],
    rotaDeMock: 'server/api/mock/carrinho/itens/[id].delete.ts',
    chamarMock: async () =>
      responderRemoverItem({
        query: {},
        instancia: `${BASE}/carrinho/itens/3084`,
        sessaoId: await sessaoComItem(),
        produtoId: '3084',
        produtos: base('produtos'),
      }),
  },

  // ------------------------------------------------------------------ Conta (proposta)
  operacaoDaConta('obterSessao', 'GET /conta/sessao', SessaoSchema, {
    fixtures: ['conta-sessao.json', 'conta-sessao-anonima.json'],
    rota: 'sessao.get',
    chamar: async () => responderSessao(pedidoDaConta()),
  }),
  operacaoDaConta('entrar', 'POST /conta/sessao', SessaoSchema, {
    fixtures: ['conta-sessao.json'],
    corpo: [CredenciaisSchema, 'conta-credenciais.requisicao.json'],
    rota: 'sessao.post',
    chamar: async () =>
      responderEntrar(pedidoDaConta({ corpo: lerFixture('conta-credenciais.requisicao.json') })),
  }),
  operacaoDaConta('sair', 'DELETE /conta/sessao', SessaoSchema, {
    fixtures: ['conta-sessao-anonima.json'],
    rota: 'sessao.delete',
    chamar: async () => responderSair(pedidoDaConta()),
  }),
  operacaoDaConta('cadastrar', 'POST /conta/cadastro', SessaoSchema, {
    fixtures: ['conta-sessao.json'],
    corpo: [CadastroSchema, 'conta-cadastro.requisicao.json'],
    rota: 'cadastro.post',
    chamar: async () =>
      responderCadastro(pedidoDaConta({ corpo: lerFixture('conta-cadastro.requisicao.json') })),
  }),
  operacaoDaConta('recuperarSenha', 'POST /conta/recuperar-senha', ConfirmacaoDaContaSchema, {
    fixtures: ['conta-recuperar-senha.json'],
    corpo: [RecuperarSenhaSchema, 'conta-recuperar-senha.requisicao.json'],
    rota: 'recuperar-senha.post',
    chamar: async () =>
      responderRecuperarSenha(
        pedidoDaConta({ corpo: lerFixture('conta-recuperar-senha.requisicao.json') }),
      ),
  }),
  operacaoDaConta('obterPerfil', 'GET /conta/perfil', PerfilSchema, {
    fixtures: ['conta-perfil.json'],
    rota: 'perfil.get',
    chamar: async () => responderPerfil(await pedidoLogado()),
  }),
  operacaoDaConta('salvarPerfil', 'PUT /conta/perfil', PerfilSchema, {
    fixtures: ['conta-perfil.json'],
    corpo: [AtualizacaoDePerfilSchema, 'conta-perfil.requisicao.json'],
    rota: 'perfil.put',
    chamar: async () =>
      responderAlterarPerfil(
        await pedidoLogado({ corpo: lerFixture('conta-perfil.requisicao.json') }),
      ),
  }),
  operacaoDaConta('trocarSenha', 'PUT /conta/senha', ConfirmacaoDaContaSchema, {
    fixtures: ['conta-senha.json'],
    corpo: [TrocaDeSenhaSchema, 'conta-senha.requisicao.json'],
    rota: 'senha.put',
    // A senha da conta de demonstração não muda: a troca é provada numa conta recém-criada.
    chamar: async () => {
      const cadastro = {
        ...(lerFixture('conta-cadastro.requisicao.json') as Record<string, unknown>),
        email: 'troca-de-senha@exemplo.com.br',
      }
      const criada = await responderCadastro(pedidoDaConta({ corpo: cadastro }))
      if (criada.tipo !== 'ok') throw new Error(`não consegui criar a conta: ${criada.tipo}`)
      return responderAlterarSenha(
        pedidoDaConta({
          sessaoId: criada.sessao!,
          corpo: lerFixture('conta-senha.requisicao.json'),
        }),
      )
    },
  }),
  operacaoDaConta('listarPedidos', 'GET /conta/pedidos', ListaDePedidosSchema, {
    fixtures: ['conta-pedidos.json'],
    rota: 'pedidos.get',
    chamar: async () => responderPedidos(await pedidoLogado()),
  }),
  operacaoDaConta('obterPedido', 'GET /conta/pedidos/{numero}', PedidoSchema, {
    fixtures: ['conta-pedido.json'],
    rota: 'pedidos/[numero].get',
    chamar: async () => responderPedido(await pedidoLogado({ parametro: 'TS-100377' })),
  }),
  operacaoDaConta('listarEnderecos', 'GET /conta/enderecos', ListaDeEnderecosSchema, {
    fixtures: ['conta-enderecos.json'],
    rota: 'enderecos.get',
    chamar: async () => responderEnderecos(await pedidoLogado()),
  }),
  operacaoDaConta('criarEndereco', 'POST /conta/enderecos', ListaDeEnderecosSchema, {
    fixtures: ['conta-enderecos.json'],
    corpo: [DadosDoEnderecoSchema, 'conta-endereco.requisicao.json'],
    rota: 'enderecos.post',
    chamar: async () =>
      responderCriarEndereco(
        await pedidoLogado({ corpo: lerFixture('conta-endereco.requisicao.json') }),
      ),
  }),
  operacaoDaConta('alterarEndereco', 'PUT /conta/enderecos/{id}', ListaDeEnderecosSchema, {
    fixtures: ['conta-enderecos.json'],
    corpo: [DadosDoEnderecoSchema, 'conta-endereco.requisicao.json'],
    rota: 'enderecos/[id].put',
    chamar: async () =>
      responderAlterarEndereco(
        await pedidoLogado({
          parametro: 'end-casa',
          corpo: lerFixture('conta-endereco.requisicao.json'),
        }),
      ),
  }),
  operacaoDaConta('removerEndereco', 'DELETE /conta/enderecos/{id}', ListaDeEnderecosSchema, {
    fixtures: ['conta-enderecos.json'],
    rota: 'enderecos/[id].delete',
    chamar: async () => responderRemoverEndereco(await pedidoLogado({ parametro: 'end-casa' })),
  }),

  // ------------------------------------------------------------------ Relacionamento
  {
    operationId: 'enviarContato',
    operacao: 'POST /contato',
    resposta: { arquivo: contato, schema: ConfirmacaoDoContatoSchema },
    requisicao: { arquivo: contato, schema: MensagemDeContatoSchema },
    fixturesDeResposta: ['contato.json'],
    fixturesDeRequisicao: ['contato.requisicao.json'],
    rotaDeMock: 'server/api/mock/contato.post.ts',
    chamarMock: () =>
      responderContato({
        query: {},
        instancia: `${BASE}/contato`,
        corpo: lerFixture('contato.requisicao.json'),
      }),
  },

  // ------------------------------------------------------------------ Relacionamento
  {
    operationId: 'assinarNewsletter',
    operacao: 'POST /newsletter',
    resposta: { arquivo: newsletter, schema: ConfirmacaoSchema },
    requisicao: { arquivo: newsletter, schema: InscricaoNewsletterSchema },
    fixturesDeResposta: [],
    fixturesDeRequisicao: ['newsletter.requisicao.json'],
    rotaDeMock: 'server/api/mock/newsletter.post.ts',
    chamarMock: () =>
      responderNewsletter({
        query: {},
        instancia: `${BASE}/newsletter`,
        corpo: lerFixture('newsletter.requisicao.json'),
      }),
  },
  {
    operationId: 'pedirAviso',
    operacao: 'POST /produtos/{id}/avise-me',
    resposta: { arquivo: newsletter, schema: ConfirmacaoSchema },
    requisicao: {
      arquivo: 'layers/relacionamento/adapters/http/avise-me.schema.ts',
      schema: PedidoDeAvisoSchema,
    },
    fixturesDeResposta: ['confirmacao.json'],
    fixturesDeRequisicao: ['avise-me.requisicao.json'],
    rotaDeMock: 'server/api/mock/produtos/[id]/avise-me.post.ts',
    chamarMock: () =>
      responderAviso({
        query: {},
        instancia: `${BASE}/produtos/4360/avise-me`,
        id: '4360',
        corpo: lerFixture('avise-me.requisicao.json'),
        produtos: base('produtos'),
      }),
  },
]

/** O corpo `application/problem+json`, comum a toda operação (404, 422 e `default`). */
export const PROBLEMA: SchemaDoAdaptador = {
  arquivo: 'layers/shared/adapters/http/problema.schema.ts',
  schema: ProblemaSchema,
}

export const FIXTURES_DE_ERRO: readonly string[] = [
  'erro-401.json',
  'erro-404.json',
  'erro-422.json',
]

/**
 * Schemas de adaptador que não são o corpo de uma operação, e sim uma parte reaproveitada por
 * outro schema do inventário. Cada um diz quem o usa.
 */
export const SCHEMAS_DE_APOIO: ReadonlyArray<SchemaDoAdaptador & { usadoPor: string }> = [
  {
    arquivo: catalogo('produto-resumo'),
    schema: ProdutoResumoSchema,
    usadoPor: 'produto, lista-de-produtos, relacionados, produtos-para-comparar',
  },
  {
    arquivo: lojas('loja-resumo'),
    schema: LojaResumoSchema,
    usadoPor: 'hub-de-lojas, loja',
  },
  {
    arquivo: conteudo('bloco-de-texto'),
    schema: BlocoDeTextoSchema,
    usadoPor: 'politica, institucional, pagina-em-blocos',
  },
]
