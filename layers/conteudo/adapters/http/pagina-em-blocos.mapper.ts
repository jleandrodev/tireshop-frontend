import {
  erroDeContrato,
  falha,
  HtmlSeguro,
  Imagem,
  ok,
  type ErroDeContrato,
  type Result,
} from '#layers/shared'
import type { Video } from '../../domain/bloco-de-texto'
import type { BlocoDaPagina, PaginaEmBlocos } from '../../domain/pagina-em-blocos'
import type { Banner, PerguntaFrequente } from '../../domain/pagina-inicial'
import {
  BlocoDaPaginaSchema,
  type BlocoDaPaginaDTO,
  type PaginaEmBlocosDTO,
} from './pagina-em-blocos.schema'
import { paraBlocos } from './politica.mapper'

// T-2102 · REQ-21-02, REQ-21-04 (ADR 0004): traduz o DTO de `GET /paginas/{slug}` para o modelo do
// contexto. A página é um contrato só (título, SEO e `indexavel` errados viram `ErroDeContrato`),
// mas cada bloco vale por si: o que não passa no `BlocoDaPaginaSchema` (tipo que este frontend não
// conhece, campo faltando) ou traz HTML fora da lista branca, imagem sem dimensão… é descartado, e
// o resto da página aparece. O HTML só entra como `HtmlSeguro`.
const ENDPOINT = 'GET /paginas/{slug}'

type Talvez<T> = Result<T, ErroDeContrato>

function paraHtml(html: string, caminho: string): Talvez<HtmlSeguro> {
  const seguro = HtmlSeguro.criar(html)
  return seguro.ok ? seguro : falha(erroDeContrato(ENDPOINT, caminho, seguro.erro.mensagem))
}

function paraImagem(dado: Parameters<typeof Imagem.de>[0], caminho: string): Talvez<Imagem> {
  const imagem = Imagem.de(dado)
  return imagem.ok ? imagem : falha(erroDeContrato(ENDPOINT, caminho, imagem.erro.motivo))
}

function todos<D, T>(itens: readonly D[], paraItem: (dto: D, i: number) => Talvez<T>): Talvez<T[]> {
  const saida: T[] = []
  for (const [indice, dto] of itens.entries()) {
    const item = paraItem(dto, indice)
    if (!item.ok) return item
    saida.push(item.valor)
  }
  return ok(saida)
}

type BannerDTO = Extract<BlocoDaPaginaDTO, { tipo: 'banner' }>['banners'][number]

function paraBanner(dto: BannerDTO, caminho: string): Talvez<Banner> {
  const computador = paraImagem(dto.imagens.computador, `${caminho}.imagens.computador`)
  if (!computador.ok) return computador
  const celular = paraImagem(dto.imagens.celular, `${caminho}.imagens.celular`)
  if (!celular.ok) return celular
  return ok({ ...dto, imagens: { computador: computador.valor, celular: celular.valor } })
}

type VideoDTO = NonNullable<Extract<BlocoDaPaginaDTO, { tipo: 'abertura' }>['video']>

function paraVideo(dto: VideoDTO | null, caminho: string): Talvez<Video | null> {
  if (!dto) return ok(null)
  const capa = paraImagem(dto.capa, `${caminho}.capa`)
  return capa.ok ? ok({ ...dto, capa: capa.valor }) : capa
}

type ItemDeFaqDTO = Extract<BlocoDaPaginaDTO, { tipo: 'perguntas' }>['itens'][number]

function paraPergunta(dto: ItemDeFaqDTO, caminho: string): Talvez<PerguntaFrequente> {
  const resposta = paraHtml(dto.respostaHtml, `${caminho}.respostaHtml`)
  return resposta.ok ? ok({ pergunta: dto.pergunta, resposta: resposta.valor }) : resposta
}

function paraBloco(dto: BlocoDaPaginaDTO, caminho: string): Talvez<BlocoDaPagina> {
  switch (dto.tipo) {
    case 'banner': {
      const banners = todos(dto.banners, (b, i) => paraBanner(b, `${caminho}.banners.${i}`))
      return banners.ok ? ok({ tipo: 'banner', banners: banners.valor }) : banners
    }
    case 'abertura': {
      const blocos = paraBlocos(ENDPOINT, dto.blocos, `${caminho}.blocos`)
      if (!blocos.ok) return blocos
      const video = paraVideo(dto.video, `${caminho}.video`)
      return video.ok ? ok({ tipo: 'abertura', blocos: blocos.valor, video: video.valor }) : video
    }
    case 'texto': {
      const blocos = paraBlocos(ENDPOINT, dto.blocos, `${caminho}.blocos`)
      return blocos.ok ? ok({ tipo: 'texto', titulo: dto.titulo, blocos: blocos.valor }) : blocos
    }
    case 'textoDeApoio': {
      const html = paraHtml(dto.html, `${caminho}.html`)
      if (!html.ok) return html
      const imagem = dto.imagem ? paraImagem(dto.imagem, `${caminho}.imagem`) : ok(null)
      if (!imagem.ok) return imagem
      return ok({
        tipo: 'textoDeApoio',
        titulo: dto.titulo,
        html: html.valor,
        imagem: imagem.valor,
      })
    }
    case 'perguntas': {
      const itens = todos(dto.itens, (item, i) => paraPergunta(item, `${caminho}.itens.${i}`))
      return itens.ok ? ok({ tipo: 'perguntas', titulo: dto.titulo, itens: itens.valor }) : itens
    }
    case 'contato': {
      const html = paraHtml(dto.html, `${caminho}.html`)
      return html.ok ? ok({ tipo: 'contato', titulo: dto.titulo, html: html.valor }) : html
    }
    case 'beneficios':
    case 'busca':
    case 'vitrine':
    case 'marcas':
    case 'lojas':
    case 'avaliacoes':
      return ok(dto)
  }
}

/** Os blocos que este frontend sabe mostrar, na ordem recebida; o resto fica de fora. */
export function paraBlocosDaPagina(dados: readonly unknown[]): BlocoDaPagina[] {
  return dados.flatMap((dado, indice) => {
    const validado = BlocoDaPaginaSchema.safeParse(dado)
    if (!validado.success) return []
    const bloco = paraBloco(validado.data, `blocos.${indice}`)
    return bloco.ok ? [bloco.valor] : []
  })
}

export function paraPaginaEmBlocos(dto: PaginaEmBlocosDTO): PaginaEmBlocos {
  return {
    slug: dto.slug,
    titulo: dto.titulo,
    seo: dto.seo,
    indexavel: dto.indexavel,
    blocos: paraBlocosDaPagina(dto.blocos),
  }
}
