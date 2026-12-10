import { lerProdutoResumo, type ProdutoResumo } from '#layers/catalogo'
import { lerBlocosDeTexto } from '#layers/conteudo'
import {
  erroDeContrato,
  falha,
  HtmlSeguro,
  Imagem,
  ok,
  type ErroDeContrato,
  type Result,
} from '#layers/shared'
import type {
  Artigo,
  ArtigoResumo,
  CategoriaDoBlog,
  CategoriaResumida,
  PaginaDeArtigos,
  PaginaDoBlog,
} from '../../domain/artigo'
import type { Autor, AutorResumo } from '../../domain/autor'
import type {
  ArtigoDTO,
  ArtigoResumoDTO,
  AutorDTO,
  AutorResumoDTO,
  CategoriaDoBlogDTO,
  CategoriaResumidaDTO,
  PaginaDeArtigosDTO,
  PaginaDoBlogDTO,
} from './blog.schema'

// T-1610 · REQ-16-01 (ADR 0004): traduz os DTOs do blog para o domínio. O DTO não sai daqui.
type ImagemDTO = ArtigoResumoDTO['imagem']

function todos<D, T>(
  itens: readonly D[],
  paraItem: (dto: D, indice: number) => Result<T, ErroDeContrato>,
): Result<T[], ErroDeContrato> {
  const saida: T[] = []
  for (const [indice, dto] of itens.entries()) {
    const item = paraItem(dto, indice)
    if (!item.ok) return item
    saida.push(item.valor)
  }
  return ok(saida)
}

function paraImagem(
  endpoint: string,
  dto: ImagemDTO,
  caminho: string,
): Result<Imagem, ErroDeContrato> {
  const imagem = Imagem.de(dto)
  return imagem.ok ? imagem : falha(erroDeContrato(endpoint, caminho, imagem.erro.motivo))
}

function paraHtml(
  endpoint: string,
  html: string,
  caminho: string,
): Result<HtmlSeguro, ErroDeContrato> {
  const seguro = HtmlSeguro.criar(html)
  return seguro.ok ? seguro : falha(erroDeContrato(endpoint, caminho, seguro.erro.mensagem))
}

/** T-2003 · REQ-20-03: o `total` só entra quando a API o manda; sem ele, a tela não mostra contagem. */
export function paraCategoriaResumida(dto: CategoriaResumidaDTO): CategoriaResumida {
  const base = { slug: dto.slug, nome: dto.nome }
  return dto.total === undefined ? base : { ...base, total: dto.total }
}

export function paraAutorResumo(
  endpoint: string,
  dto: AutorResumoDTO,
  caminho: string,
): Result<AutorResumo, ErroDeContrato> {
  const base = { slug: dto.slug, nome: dto.nome, tipo: dto.tipo }
  if (!dto.foto) return ok({ ...base, foto: null })
  const foto = paraImagem(endpoint, dto.foto, `${caminho}.foto`)
  return foto.ok ? ok({ ...base, foto: foto.valor }) : foto
}

export function paraAutor(
  endpoint: string,
  dto: AutorDTO,
  caminho: string,
): Result<Autor, ErroDeContrato> {
  const resumo = paraAutorResumo(endpoint, dto, caminho)
  if (!resumo.ok) return resumo
  return ok({
    ...resumo.valor,
    credencial: dto.credencial,
    bio: dto.bio,
    totalDeArtigos: dto.totalDeArtigos,
  })
}

export function paraAutores(
  endpoint: string,
  itens: readonly AutorDTO[],
): Result<Autor[], ErroDeContrato> {
  return todos(itens, (dto, i) => paraAutor(endpoint, dto, `itens.${i}`))
}

function paraArtigoResumo(
  endpoint: string,
  dto: ArtigoResumoDTO,
  caminho: string,
): Result<ArtigoResumo, ErroDeContrato> {
  const imagem = paraImagem(endpoint, dto.imagem, `${caminho}.imagem`)
  if (!imagem.ok) return imagem
  const autor = paraAutorResumo(endpoint, dto.autor, `${caminho}.autor`)
  if (!autor.ok) return autor
  return ok({
    slug: dto.slug,
    titulo: dto.titulo,
    resumo: dto.resumo,
    categoria: paraCategoriaResumida(dto.categoria),
    autor: autor.valor,
    publicadoEm: dto.publicadoEm,
    imagem: imagem.valor,
  })
}

function paraResumos(
  endpoint: string,
  itens: readonly ArtigoResumoDTO[],
  prefixo: string,
): Result<ArtigoResumo[], ErroDeContrato> {
  return todos(itens, (dto, i) => paraArtigoResumo(endpoint, dto, `${prefixo}.${i}`))
}

export function paraPaginaDeArtigos(
  endpoint: string,
  dto: PaginaDeArtigosDTO,
): Result<PaginaDeArtigos, ErroDeContrato> {
  const itens = paraResumos(endpoint, dto.itens, 'itens')
  return itens.ok ? ok({ ...dto, itens: itens.valor }) : itens
}

function paraProdutos(
  endpoint: string,
  itens: readonly unknown[],
): Result<ProdutoResumo[], ErroDeContrato> {
  return todos(itens, (dado, i) => {
    const produto = lerProdutoResumo(dado)
    if (produto.ok) return produto
    return falha(
      erroDeContrato(
        endpoint,
        `produtosRelacionados.${i}.${produto.erro.caminho}`,
        produto.erro.mensagem,
      ),
    )
  })
}

export function paraArtigo(endpoint: string, dto: ArtigoDTO): Result<Artigo, ErroDeContrato> {
  const imagem = paraImagem(endpoint, dto.imagem, 'imagem')
  if (!imagem.ok) return imagem
  const autor = paraAutor(endpoint, dto.autor, 'autor')
  if (!autor.ok) return autor
  const corpo = lerBlocosDeTexto(endpoint, dto.blocos, 'blocos')
  if (!corpo.ok) return corpo
  const produtos = paraProdutos(endpoint, dto.produtosRelacionados)
  if (!produtos.ok) return produtos
  const relacionados = paraResumos(endpoint, dto.relacionados, 'relacionados')
  if (!relacionados.ok) return relacionados

  return ok({
    slug: dto.slug,
    titulo: dto.titulo,
    resumo: dto.resumo,
    categoria: paraCategoriaResumida(dto.categoria),
    autor: autor.valor,
    publicadoEm: dto.publicadoEm,
    atualizadoEm: dto.atualizadoEm,
    imagem: imagem.valor,
    linhaDeApoio: dto.linhaDeApoio,
    resumoDoTexto: dto.resumoDoTexto?.trim() || null,
    corpo: corpo.valor,
    produtosRelacionados: produtos.valor,
    relacionados: relacionados.valor,
    seo: dto.seo,
  })
}

export function paraPaginaDoBlog(
  endpoint: string,
  dto: PaginaDoBlogDTO,
): Result<PaginaDoBlog, ErroDeContrato> {
  const introducao = paraHtml(endpoint, dto.introducaoHtml, 'introducaoHtml')
  if (!introducao.ok) return introducao
  let destaque: ArtigoResumo | null = null
  if (dto.destaque) {
    const artigo = paraArtigoResumo(endpoint, dto.destaque, 'destaque')
    if (!artigo.ok) return artigo
    destaque = artigo.valor
  }
  const maisLidos = paraResumos(endpoint, dto.maisLidos, 'maisLidos')
  if (!maisLidos.ok) return maisLidos
  const autores = todos(dto.autores, (autor, i) => paraAutorResumo(endpoint, autor, `autores.${i}`))
  if (!autores.ok) return autores

  return ok({
    titulo: dto.titulo,
    introducao: introducao.valor,
    destaque,
    maisLidos: maisLidos.valor,
    categorias: dto.categorias.map(paraCategoriaResumida),
    autores: autores.valor,
    seo: dto.seo,
  })
}

export function paraCategoriaDoBlog(
  endpoint: string,
  dto: CategoriaDoBlogDTO,
): Result<CategoriaDoBlog, ErroDeContrato> {
  const introducao = paraHtml(endpoint, dto.introducaoHtml, 'introducaoHtml')
  if (!introducao.ok) return introducao
  return ok({ slug: dto.slug, nome: dto.nome, introducao: introducao.valor, seo: dto.seo })
}
