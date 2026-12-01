import { lerProdutoResumo, type ProdutoResumo } from '#layers/catalogo'
import { erroDeContrato, falha, ok, type ErroDeContrato, type Result } from '#layers/shared'
import { criarBannerLoja, type BannerLoja, type DestinoDoBanner } from '../../domain/banner-loja'
import { criarMarca, type GrupoDeMarcas, type Marca } from '../../domain/grupo-de-marcas'
import { Loja, type ServicoDaLoja } from '../../domain/loja'
import type { LojaDTO } from './loja.schema'
import {
  comoContrato,
  paraImagem,
  paraPartesDoResumo,
  paraPerguntas,
  paraTextoDeApoio,
  type Origem,
} from './partes-da-loja.mapper'

// T-1209 · REQ-12-14, REQ-12-25 (docs/api/openapi.yaml, Loja): traduz o DTO de `GET
// /lojas/{slug}` para o agregado. Cada produto da vitrine passa pelo leitor publicado pelo
// Catálogo (`lerProdutoResumo`, context-map.md), com o preço da loja como veio (sem calcular
// nada). Os nulos da API (`cnpj`, `instagram`, `imagemCelular`, `servicos[].foto`...) viram
// ausência. O DTO não sai de adapters/.
const ENDPOINT = 'GET /lojas/{slug}'

function paraDestino(dto: LojaDTO['banners'][number]['destino']): DestinoDoBanner {
  // O schema já garante a `url` quando o tipo é `url`.
  return dto.tipo === 'url' ? { tipo: 'url', url: dto.url ?? '' } : { tipo: dto.tipo }
}

function paraBanners(
  dto: LojaDTO['banners'],
  origem: Origem,
): Result<BannerLoja[], ErroDeContrato> {
  const banners: BannerLoja[] = []
  for (const [indice, item] of dto.entries()) {
    const campo = `banners.${indice}`
    const imagem = paraImagem(item.imagem, origem, `${campo}.imagem`)
    if (!imagem.ok) return imagem
    let imagemCelular
    if (item.imagemCelular) {
      const celular = paraImagem(item.imagemCelular, origem, `${campo}.imagemCelular`)
      if (!celular.ok) return celular
      imagemCelular = celular.valor
    }
    const banner = comoContrato(
      criarBannerLoja({ imagem: imagem.valor, imagemCelular, destino: paraDestino(item.destino) }),
      origem,
      `${campo}.imagem.alt`,
    )
    if (!banner.ok) return banner
    banners.push(banner.valor)
  }
  return ok(banners)
}

function paraVitrine(dto: readonly unknown[]): Result<ProdutoResumo[], ErroDeContrato> {
  const produtos: ProdutoResumo[] = []
  for (const [indice, item] of dto.entries()) {
    const produto = lerProdutoResumo(item)
    if (!produto.ok) {
      const caminho = produto.erro.caminho
        ? `vitrine.${indice}.${produto.erro.caminho}`
        : `vitrine.${indice}`
      return falha(erroDeContrato(ENDPOINT, caminho, produto.erro.mensagem))
    }
    produtos.push(produto.valor)
  }
  return ok(produtos)
}

function paraServicos(
  dto: LojaDTO['servicos'],
  origem: Origem,
): Result<ServicoDaLoja[], ErroDeContrato> {
  const servicos: ServicoDaLoja[] = []
  for (const [indice, item] of dto.entries()) {
    let foto
    if (item.foto) {
      const imagem = paraImagem(item.foto, origem, `servicos.${indice}.foto`)
      if (!imagem.ok) return imagem
      foto = imagem.valor
    }
    servicos.push({ nome: item.nome, texto: item.texto ?? undefined, foto })
  }
  return ok(servicos)
}

function paraMarcas(
  dto: LojaDTO['marcas'],
  origem: Origem,
): Result<GrupoDeMarcas[], ErroDeContrato> {
  const grupos: GrupoDeMarcas[] = []
  for (const [indiceGrupo, grupo] of dto.entries()) {
    const marcas: Marca[] = []
    for (const [indice, item] of grupo.itens.entries()) {
      const campo = `marcas.${indiceGrupo}.itens.${indice}.logo`
      const logo = paraImagem(item.logo, origem, campo)
      if (!logo.ok) return logo
      const marca = comoContrato(criarMarca({ nome: item.nome, logo: logo.valor }), origem, campo)
      if (!marca.ok) return marca
      marcas.push(marca.valor)
    }
    grupos.push({ grupo: grupo.grupo, rotulo: grupo.rotulo, marcas })
  }
  return ok(grupos)
}

export function paraLoja(dto: LojaDTO): Result<Loja, ErroDeContrato> {
  const origem: Origem = { endpoint: ENDPOINT, caminho: '' }

  const partes = paraPartesDoResumo(dto, origem, {
    instagram: dto.instagram ?? undefined,
    facebook: dto.facebook ?? undefined,
  })
  if (!partes.ok) return partes
  const banners = paraBanners(dto.banners, origem)
  if (!banners.ok) return banners
  const vitrine = paraVitrine(dto.vitrine)
  if (!vitrine.ok) return vitrine
  const servicos = paraServicos(dto.servicos, origem)
  if (!servicos.ok) return servicos
  const marcas = paraMarcas(dto.marcas, origem)
  if (!marcas.ok) return marcas
  const textoApoio = paraTextoDeApoio(dto.textoApoio, origem)
  if (!textoApoio.ok) return textoApoio
  const faq = paraPerguntas(dto.faq, origem)
  if (!faq.ok) return faq

  return comoContrato(
    Loja.criar({
      slug: dto.slug,
      cidade: dto.cidade,
      uf: dto.uf,
      nome: dto.nome,
      ...partes.valor,
      servicosResumo: dto.servicosResumo,
      agendamentoUrl: dto.agendamentoUrl ?? undefined,
      cnpj: dto.cnpj ?? undefined,
      apresentacao: dto.apresentacao,
      orcamentoUrl: dto.orcamentoUrl,
      banners: banners.valor,
      vitrine: vitrine.valor,
      vitrineIlustrativa: dto.ilustrativo.vitrine,
      servicos: servicos.valor,
      marcas: marcas.valor,
      mapa: dto.mapa,
      condicoes: dto.condicoes,
      textoApoio: textoApoio.valor,
      faq: faq.valor,
      seo: dto.seo,
    }),
    origem,
    'slug',
  )
}
