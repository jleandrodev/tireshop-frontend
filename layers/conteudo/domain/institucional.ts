import type { Imagem } from '#layers/shared'
import type { BlocoDeTexto, Video } from './bloco-de-texto'
import type { SeoDaPagina } from './pagina-inicial'

// T-1101 · REQ-11-01, REQ-11-03, REQ-11-07 (docs/domain/conteudo.md): a página Sobre nós. Modelo
// raso, como `Politica`: tipos `readonly` e funções puras que organizam a página em abertura
// (hero), linhas de duas colunas e estoque. Nenhuma seção é procurada por posição fixa nem pelo
// texto do título: a regra é geral (pedido de 23/11; Pendências do módulo 11).
export type SecaoInstitucional = {
  /** `null`: a seção de abertura (a do H1). */
  readonly titulo: string | null
  readonly blocos: readonly BlocoDeTexto[]
}

export type Fato = { readonly titulo: string; readonly texto: string }

export type EstoqueInstitucional = {
  readonly titulo: string
  readonly blocos: readonly BlocoDeTexto[]
  readonly fotos: readonly Imagem[]
}

export type Institucional = {
  /** O H1 ("Olá, somos a TireShop!"). */
  readonly titulo: string
  readonly secoes: readonly SecaoInstitucional[]
  readonly fatos: readonly Fato[]
  /** O texto de apoio ao lado dos cartões das lojas. */
  readonly lojasTexto: string
  readonly estoque: EstoqueInstitucional
  readonly seo: SeoDaPagina
}

function semVideo(blocos: readonly BlocoDeTexto[]): readonly BlocoDeTexto[] {
  return blocos.filter((bloco) => bloco.tipo !== 'video')
}

function videosDe(blocos: readonly BlocoDeTexto[]): readonly Video[] {
  return blocos.flatMap((bloco) => (bloco.tipo === 'video' ? [bloco.video] : []))
}

export type Abertura = {
  readonly titulo: string
  /** Os blocos de texto da seção de abertura (sem o vídeo). */
  readonly blocos: readonly BlocoDeTexto[]
  readonly video: Video | null
}

/** REQ-11-01: o H1 e a primeira seção sem título (texto de um lado, vídeo do outro). */
export function abertura(institucional: Institucional): Abertura {
  const secao = institucional.secoes.find((item) => item.titulo === null)
  return {
    titulo: institucional.titulo,
    blocos: secao ? semVideo(secao.blocos) : [],
    video: secao ? (videosDe(secao.blocos)[0] ?? null) : null,
  }
}

export type ColunaDeTexto = {
  readonly tipo: 'texto'
  readonly titulo: string
  readonly blocos: readonly BlocoDeTexto[]
}

export type ColunaDeVideo = { readonly tipo: 'video'; readonly video: Video }

export type Coluna = ColunaDeTexto | ColunaDeVideo

export type Linha = readonly Coluna[]

/** REQ-11-03: cada seção com título vira uma coluna de texto e, se tiver vídeo, uma coluna de
 *  vídeo logo depois; as colunas são agrupadas duas a duas (a última linha pode ter uma só). */
export function linhas(institucional: Institucional): readonly Linha[] {
  const colunas: Coluna[] = institucional.secoes.flatMap((secao): Coluna[] => {
    if (secao.titulo === null) return []
    return [
      { tipo: 'texto', titulo: secao.titulo, blocos: semVideo(secao.blocos) },
      ...videosDe(secao.blocos).map((video): Coluna => ({ tipo: 'video', video })),
    ]
  })
  const agrupadas: Coluna[][] = []
  for (let i = 0; i < colunas.length; i += 2) agrupadas.push(colunas.slice(i, i + 2))
  return agrupadas
}

/** REQ-11-07: os blocos do estoque cortados no primeiro `titulo` — o segundo texto começa nele.
 *  Sem `titulo`, uma coluna só. */
export function estoqueEmColunas(
  institucional: Institucional,
): readonly (readonly BlocoDeTexto[])[] {
  const { blocos } = institucional.estoque
  const corte = blocos.findIndex((bloco) => bloco.tipo === 'titulo')
  if (corte <= 0) return [blocos]
  return [blocos.slice(0, corte), blocos.slice(corte)]
}

/** Os vídeos da página, na ordem em que aparecem. */
export function videos(institucional: Institucional): readonly Video[] {
  return institucional.secoes.flatMap((secao) => videosDe(secao.blocos))
}
