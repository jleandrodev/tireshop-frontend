import { falha, ok, type HtmlSeguro, type Result } from '#layers/shared'
import type { PerguntaFrequente } from './pagina-inicial'

// T-1001 · REQ-10-04, REQ-10-05 (docs/domain/conteudo.md): o corpo editorial das políticas (e,
// no módulo 11, do Sobre nós) é uma lista de blocos, na ordem de exibição. União fechada por
// `tipo`: a tela trata cada caso, e um tipo novo só entra com task (o `video` é da T-1101). Todo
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

export type BlocoDeTexto =
  BlocoParagrafo | BlocoTitulo | BlocoLista | BlocoPassos | BlocoAviso | BlocoFaq

export type TipoDeBloco = BlocoDeTexto['tipo']

export type BlocoInvalido = { readonly tipo: 'BlocoInvalido'; readonly motivo: string }

/** O único bloco com regra: o nível do subtítulo é 2 ou 3 (o H1 é o título da página). */
export function criarTitulo(nivel: number, texto: string): Result<BlocoTitulo, BlocoInvalido> {
  if (nivel !== 2 && nivel !== 3) {
    return falha({ tipo: 'BlocoInvalido', motivo: `nível de título fora de 2 ou 3: ${nivel}` })
  }
  return ok({ tipo: 'titulo', nivel, texto })
}
