// T-1303 · REQ-13-04 (ADR 0011): o `sitemap.xml` com as páginas indexáveis que os contratos
// conhecem — Home, hub e páginas de loja (`GET /lojas`), políticas (`GET /politicas`), Sobre nós,
// Contato, Comparar, as categorias do menu (`GET /navegacao`: departamentos, aros e marcas) e o blog
// (`GET /blog/sitemap`; T-1625). Lê a API pelo
// `ClienteHttp`, validando nos schemas dos contextos — nunca pelas fixtures —, então vale igual com
// o mock interno ou com a API real. Fora de produção, 404 (não há o que indexar); se qualquer uma
// das chamadas falhar, 503 (nunca um sitemap pela metade). Produtos ficam de fora: não há
// endpoint barato que liste todos (Pendências do módulo 13).
//
// Só schemas e módulos sem Vue, importados por caminho de arquivo: os repositórios e casos de uso
// passam pela API pública dos contextos, que exporta composables do Nuxt e não cabe no servidor.
// Este arquivo é composição (como `app/`), não um contexto.
import { defineEventHandler, setResponseHeader, setResponseStatus } from 'h3'
import { SitemapDoBlogSchema } from '../../layers/blog/adapters/http/blog.schema'
import { NavegacaoSchema } from '../../layers/conteudo/adapters/http/navegacao.schema'
import { ListaDePoliticasSchema } from '../../layers/conteudo/adapters/http/politica.schema'
import { HubDeLojasSchema } from '../../layers/lojas/adapters/http/hub-de-lojas.schema'
import { criarClienteHttp, type ClienteHttp } from '../../layers/shared/http/cliente-http'
import { montarConfiguracaoDoClienteHttp } from '../../layers/shared/http/use-cliente-http'
import { rotas } from '../../layers/shared/routing/rotas'
import { ehIndexavel } from '../../layers/shared/seo/robots'
import {
  caminhoDeCategoria,
  caminhosDoBlog,
  urlsDoSitemap,
  xmlDoSitemap,
} from '../../layers/shared/seo/sitemap'

export type RespostaDoSitemap =
  { status: 200; corpo: string } | { status: 404 | 503; corpo: string }

export async function responderSitemap(opcoes: {
  indexavel: boolean
  siteUrl: string
  api: ClienteHttp
}): Promise<RespostaDoSitemap> {
  if (!opcoes.indexavel) return { status: 404, corpo: 'Não encontrado' }

  const [navegacao, politicas, hub, blog] = await Promise.all([
    opcoes.api.obter('/navegacao', { schema: NavegacaoSchema }),
    opcoes.api.obter('/politicas', { schema: ListaDePoliticasSchema }),
    opcoes.api.obter('/lojas', { schema: HubDeLojasSchema }),
    opcoes.api.obter('/blog/sitemap', { schema: SitemapDoBlogSchema }),
  ])
  if (!navegacao.ok || !politicas.ok || !hub.ok || !blog.ok) {
    return { status: 503, corpo: 'Sitemap indisponível: a API não respondeu' }
  }

  const categorias = [
    ...navegacao.valor.departamentos.flatMap((departamento) => [
      departamento.href,
      ...departamento.aros.map((aro) => aro.href),
    ]),
    ...navegacao.valor.marcas.map((marca) => marca.href),
  ]
    .map(caminhoDeCategoria)
    .filter((caminho): caminho is string => caminho !== undefined)

  const caminhos = [
    rotas.home(),
    rotas.lojas(),
    ...hub.valor.lojas.map((loja) => rotas.loja(loja.slug)),
    ...politicas.valor.itens.map((politica) => rotas.politica(politica.slug)),
    rotas.sobreNos(),
    rotas.comparar(),
    rotas.contato(),
    ...categorias,
    ...caminhosDoBlog(blog.valor.itens),
  ]
  return { status: 200, corpo: xmlDoSitemap(urlsDoSitemap(opcoes.siteUrl, caminhos)) }
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event).public
  const clienteHttp = criarClienteHttp(
    montarConfiguracaoDoClienteHttp({
      apiBase: String(config.apiBase),
      tempoLimiteMs: Number(config.apiTempoLimiteMs),
      evento: event,
      fetch: (...args: Parameters<typeof fetch>) => fetch(...args),
    }),
  )

  const resposta = await responderSitemap({
    indexavel: ehIndexavel(config.indexavel),
    siteUrl: String(config.siteUrl),
    api: clienteHttp,
  })

  setResponseStatus(event, resposta.status)
  if (resposta.status !== 200) {
    setResponseHeader(event, 'content-type', 'text/plain; charset=utf-8')
    setResponseHeader(event, 'cache-control', 'no-store')
    return resposta.corpo
  }
  // Uma hora na CDN/proxy, como as outras páginas (só o cabeçalho, sem o cache interno do Nitro:
  // ver o comentário de `routeRules` em nuxt.config.ts).
  setResponseHeader(event, 'content-type', 'application/xml; charset=utf-8')
  setResponseHeader(event, 'cache-control', 'public, max-age=3600, s-maxage=3600')
  return resposta.corpo
})
