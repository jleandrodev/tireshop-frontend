import { falha, ok, type HtmlSeguro, type Imagem, type Result } from '#layers/shared'
import type { PerguntaFrequente } from './pagina-inicial'

// T-1001 · REQ-10-04, REQ-10-05 (docs/domain/conteudo.md): o corpo editorial das políticas (e,
// no módulo 11, do Sobre nós) é uma lista de blocos, na ordem de exibição. União fechada por
// `tipo`: a tela trata cada caso, e um tipo novo só entra com task (o `video` veio na T-1101). Todo
// HTML chega como `HtmlSeguro` (a lista branca roda no adaptador); o texto nunca é alterado aqui.

export type NivelDeTitulo = 2 | 3

export type BlocoParagrafo = { readonly tipo: 'paragrafo'; readonly html: HtmlSeguro }

export type BlocoTitulo = {
  readonly tipo: 'titulo'
  readonly nivel: NivelDeTitulo
  readonly texto: string
}

export type BlocoLista = { readonly tipo: 'lista'; readonly itens: readonly HtmlSeguro[] }

export type BlocoPassos = { readonly tipo: 'passos'; readonly itens: readonly HtmlSeguro[] }

export type BlocoAviso = { readonly tipo: 'aviso'; readonly html: HtmlSeguro }

export type BlocoFaq = { readonly tipo: 'faq'; readonly itens: readonly PerguntaFrequente[] }

// T-1101 · REQ-11-04: o vídeo do Sobre nós — só YouTube; a capa é a imagem mostrada antes do
// toque (o player só carrega depois, ADR 0012).
export type Video = {
  readonly id: string
  readonly provedor: 'youtube'
  readonly titulo: string
  /** `null`: sem canal na legenda. */
  readonly canal: string | null
  readonly capa: Imagem
}

export type BlocoVideo = { readonly tipo: 'video'; readonly video: Video }

// T-1603 · REQ-16-03: a ilustração no meio de um artigo do blog, com legenda opcional.
export type BlocoImagem = {
  readonly tipo: 'imagem'
  readonly imagem: Imagem
  readonly legenda: string | null
}

export type BlocoDeTexto =
  | BlocoParagrafo
  | BlocoTitulo
  | BlocoLista
  | BlocoPassos
  | BlocoAviso
  | BlocoFaq
  | BlocoVideo
  | BlocoImagem

export type TipoDeBloco = BlocoDeTexto['tipo']

export type BlocoInvalido = { readonly tipo: 'BlocoInvalido'; readonly motivo: string }

/** O único bloco com regra: o nível do subtítulo é 2 ou 3 (o H1 é o título da página). */
export function criarTitulo(nivel: number, texto: string): Result<BlocoTitulo, BlocoInvalido> {
  if (nivel !== 2 && nivel !== 3) {
    return falha({ tipo: 'BlocoInvalido', motivo: `nível de título fora de 2 ou 3: ${nivel}` })
  }
  return ok({ tipo: 'titulo', nivel, texto })
}
