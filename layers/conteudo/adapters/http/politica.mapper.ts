import {
  erroDeContrato,
  falha,
  HtmlSeguro,
  Imagem,
  ok,
  type ErroDeContrato,
  type Result,
} from '#layers/shared'
import type { BlocoDeTexto } from '../../domain/bloco-de-texto'
import type { ResumoDePolitica } from '../../domain/menu-de-politicas'
import { criarPolitica, type Politica } from '../../domain/politica'
import type { BlocoDeTextoDTO } from './bloco-de-texto.schema'
import type { ListaDePoliticasDTO, PoliticaDTO } from './politica.schema'

// T-1005 · REQ-10-05, REQ-10-13 (ADR 0004): traduz os DTOs das políticas para o modelo do
// contexto. O DTO não sai de adapters/. Todo campo de HTML (parágrafo, aviso, item de lista,
// passo, resposta do FAQ e o contato) só passa como `HtmlSeguro`; o primeiro que a lista branca
// recusa vira `ErroDeContrato` com o caminho dele (ex.: `blocos.0.html`). O texto não é tocado.

function paraHtml(
  endpoint: string,
  html: string,
  caminho: string,
): Result<HtmlSeguro, ErroDeContrato> {
  const seguro = HtmlSeguro.criar(html)
  return seguro.ok ? seguro : falha(erroDeContrato(endpoint, caminho, seguro.erro.mensagem))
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

/** Exportado para o Sobre nós (T-1104), que usa os mesmos blocos. */
export function paraBlocos(
  endpoint: string,
  blocos: readonly BlocoDeTextoDTO[],
  prefixo: string,
): Result<BlocoDeTexto[], ErroDeContrato> {
  return todos(blocos, (dto, indice): Result<BlocoDeTexto, ErroDeContrato> => {
    const caminho = `${prefixo}.${indice}`
    switch (dto.tipo) {
      case 'paragrafo':
      case 'aviso': {
        const html = paraHtml(endpoint, dto.html, `${caminho}.html`)
        return html.ok ? ok({ tipo: dto.tipo, html: html.valor }) : html
      }
      case 'titulo':
        return ok({ tipo: 'titulo', nivel: dto.nivel, texto: dto.texto })
      case 'lista':
      case 'passos': {
        const itens = todos(dto.itens, (item, i) =>
          paraHtml(endpoint, item, `${caminho}.itens.${i}`),
        )
        return itens.ok ? ok({ tipo: dto.tipo, itens: itens.valor }) : itens
      }
      case 'faq': {
        const itens = todos(dto.itens, (item, i) => {
          const resposta = paraHtml(
            endpoint,
            item.respostaHtml,
            `${caminho}.itens.${i}.respostaHtml`,
          )
          return resposta.ok ? ok({ pergunta: item.pergunta, resposta: resposta.valor }) : resposta
        })
        return itens.ok ? ok({ tipo: 'faq', itens: itens.valor }) : itens
      }
      case 'imagem': {
        const imagem = Imagem.de(dto.imagem)
        if (!imagem.ok) {
          return falha(erroDeContrato(endpoint, `${caminho}.imagem`, imagem.erro.motivo))
        }
        return ok({ tipo: 'imagem', imagem: imagem.valor, legenda: dto.legenda })
      }
      case 'video': {
        const capa = Imagem.de(dto.video.capa)
        if (!capa.ok) {
          return falha(erroDeContrato(endpoint, `${caminho}.video.capa`, capa.erro.motivo))
        }
        return ok({ tipo: 'video', video: { ...dto.video, capa: capa.valor } })
      }
    }
  })
}

export function paraResumosDePoliticas(dto: ListaDePoliticasDTO): ResumoDePolitica[] {
  return dto.itens.map((item) => ({
    slug: item.slug,
    rotuloMenu: item.rotuloMenu,
    icone: item.icone,
  }))
}

export function paraPolitica(dto: PoliticaDTO): Result<Politica, ErroDeContrato> {
  const endpoint = `GET /politicas/${dto.slug}`
  const blocos = paraBlocos(endpoint, dto.blocos, 'blocos')
  if (!blocos.ok) return blocos

  let contato: HtmlSeguro | null = null
  if (dto.contatoHtml !== null) {
    const html = paraHtml(endpoint, dto.contatoHtml, 'contatoHtml')
    if (!html.ok) return html
    contato = html.valor
  }

  return ok(
    criarPolitica({
      slug: dto.slug,
      titulo: dto.titulo,
      rotuloMenu: dto.rotuloMenu,
      icone: dto.icone,
      atualizadoEm: dto.atualizadoEm,
      blocos: blocos.valor,
      contato,
      seo: dto.seo,
    }),
  )
}
