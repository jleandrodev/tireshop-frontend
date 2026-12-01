import type { HtmlSeguro } from '#layers/shared'

// T-1203/T-1204 · REQ-12-05, REQ-12-19 (docs/domain/lojas.md): o que a loja e o hub têm em comum no
// fim da página — o texto de apoio da liveSEO ou, sem ele, o FAQ — e o SEO. O texto de apoio vence
// o FAQ, mesmo havendo perguntas (as perguntas ainda entram no `FAQPage` dos metadados).
export type TextoDeApoioDaLoja = {
  /** `null`: o HTML já começa com o próprio `h2` (caso do hub). */
  readonly titulo: string | null
  readonly html: HtmlSeguro
}

export type PerguntaDaLoja = {
  readonly pergunta: string
  readonly resposta: HtmlSeguro
}

export type SeoDaLoja = {
  readonly titulo: string
  readonly descricao: string
}

export type Fechamento = 'texto' | 'faq' | 'nada'

export function fechamentoDe(
  textoApoio: TextoDeApoioDaLoja | undefined,
  faq: readonly PerguntaDaLoja[],
): Fechamento {
  if (textoApoio) return 'texto'
  return faq.length > 0 ? 'faq' : 'nada'
}
