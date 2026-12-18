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
  ArtigoDoBlog,
  Banner,
  PaginaInicial,
  PerguntaFrequente,
} from '../../domain/pagina-inicial'
import type { PaginaInicialDTO } from './pagina-inicial.schema'

// T-0903 · REQ-09-01, REQ-09-12, REQ-09-13, REQ-09-17 (ADR 0004): traduz o DTO de `GET /home`
// para o modelo do contexto. O DTO não sai de adapters/. O texto de apoio e as respostas das
// perguntas só passam como `HtmlSeguro` (a lista branca recusa `<script>`, atributo de evento…).
const ENDPOINT = 'GET /home'

type ImagemDTO = PaginaInicialDTO['blog'][number]['imagem']

function paraImagem(dto: ImagemDTO, caminho: string): Result<Imagem, ErroDeContrato> {
  const imagem = Imagem.de(dto)
  return imagem.ok ? imagem : falha(erroDeContrato(ENDPOINT, caminho, imagem.erro.motivo))
}

function paraHtml(html: string, caminho: string): Result<HtmlSeguro, ErroDeContrato> {
  const seguro = HtmlSeguro.criar(html)
  return seguro.ok ? seguro : falha(erroDeContrato(ENDPOINT, caminho, seguro.erro.mensagem))
}

function paraBanner(
  dto: PaginaInicialDTO['banners'][number],
  indice: number,
): Result<Banner, ErroDeContrato> {
  const computador = paraImagem(dto.imagens.computador, `banners.${indice}.imagens.computador`)
  if (!computador.ok) return computador
  const celular = paraImagem(dto.imagens.celular, `banners.${indice}.imagens.celular`)
  if (!celular.ok) return celular
  return ok({
    id: dto.id,
    titulo: dto.titulo,
    texto: dto.texto,
    chamada: dto.chamada,
    href: dto.href,
    imagens: { computador: computador.valor, celular: celular.valor },
  })
}

function paraArtigo(
  dto: PaginaInicialDTO['blog'][number],
  indice: number,
): Result<ArtigoDoBlog, ErroDeContrato> {
  const imagem = paraImagem(dto.imagem, `blog.${indice}.imagem`)
  if (!imagem.ok) return imagem
  return ok({ ...dto, imagem: imagem.valor })
}

function paraPergunta(
  dto: PaginaInicialDTO['faq'][number],
  indice: number,
): Result<PerguntaFrequente, ErroDeContrato> {
  const resposta = paraHtml(dto.respostaHtml, `faq.${indice}.respostaHtml`)
  if (!resposta.ok) return resposta
  return ok({ pergunta: dto.pergunta, resposta: resposta.valor })
}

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

export function paraPaginaInicial(dto: PaginaInicialDTO): Result<PaginaInicial, ErroDeContrato> {
  const banners = todos(dto.banners, paraBanner)
  if (!banners.ok) return banners
  const blog = todos(dto.blog, paraArtigo)
  if (!blog.ok) return blog
  // HTML recusado tira só o trecho, não a Home: o corpo do texto de apoio fica vazio (o título é o
  // H1) e a pergunta sai da lista.
  const faq = dto.faq.map(paraPergunta).flatMap((item) => (item.ok ? [item.valor] : []))
  const textoApoio = paraHtml(dto.textoApoio.html, 'textoApoio.html')
  const corpoDoApoio = textoApoio.ok ? textoApoio : paraHtml('', 'textoApoio.html')
  if (!corpoDoApoio.ok) return corpoDoApoio

  return ok({
    banners: banners.valor,
    beneficios: dto.beneficios,
    entrega: dto.entrega,
    seguranca: dto.seguranca,
    blog: blog.valor,
    textoApoio: { titulo: dto.textoApoio.titulo, html: corpoDoApoio.valor },
    faq,
    seo: dto.seo,
  })
}
