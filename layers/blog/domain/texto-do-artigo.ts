import type { BlocoDeTexto } from '#layers/conteudo'

// T-1604 · REQ-16-03 (docs/domain/blog.md): o que se calcula do corpo do artigo.
export type ItemDoSumario = {
  /** Posição do título no corpo, para a tela pôr o mesmo `id` nele. */
  readonly indice: number
  readonly ancora: string
  readonly texto: string
}

export const PALAVRAS_POR_MINUTO = 200

function ancoraDe(texto: string): string {
  const limpa = texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return limpa || 'secao'
}

/** Os títulos de nível 2, cada um com uma âncora única, na ordem do texto. */
export function sumarioDe(corpo: readonly BlocoDeTexto[]): ItemDoSumario[] {
  const usadas = new Set<string>()
  const itens: ItemDoSumario[] = []
  for (const [indice, bloco] of corpo.entries()) {
    if (bloco.tipo !== 'titulo' || bloco.nivel !== 2) continue
    const base = ancoraDe(bloco.texto)
    let ancora = base
    for (let n = 2; usadas.has(ancora); n += 1) ancora = `${base}-${n}`
    usadas.add(ancora)
    itens.push({ indice, ancora, texto: bloco.texto })
  }
  return itens
}

/**
 * T-1803 · REQ-18-03: onde o sumário entra quando o artigo não tem resumo — depois da introdução,
 * isto é, dos blocos que vêm antes do primeiro título de nível 2. Sem nenhum H2, tudo é introdução.
 */
export function dividirCorpoNaIntroducao(corpo: readonly BlocoDeTexto[]): {
  readonly introducao: readonly BlocoDeTexto[]
  readonly resto: readonly BlocoDeTexto[]
} {
  const posicao = corpo.findIndex((bloco) => bloco.tipo === 'titulo' && bloco.nivel === 2)
  if (posicao === -1) return { introducao: corpo, resto: [] }
  return { introducao: corpo.slice(0, posicao), resto: corpo.slice(posicao) }
}

function semTags(html: string): string {
  return html.replace(/<[^<>]*>/g, ' ')
}

function textosDoBloco(bloco: BlocoDeTexto): string[] {
  switch (bloco.tipo) {
    case 'paragrafo':
    case 'aviso':
      return [semTags(bloco.html.html)]
    case 'titulo':
      return [bloco.texto]
    case 'lista':
    case 'passos':
      return bloco.itens.map((item) => semTags(item.html))
    case 'faq':
      return bloco.itens.flatMap((item) => [item.pergunta, semTags(item.resposta.html)])
    case 'imagem':
      return [bloco.legenda ?? '']
    case 'video':
      return []
  }
}

/** Palavras do corpo a 200 por minuto, arredondado para cima, no mínimo 1. */
export function minutosDeLeitura(corpo: readonly BlocoDeTexto[]): number {
  const palavras = corpo.flatMap(textosDoBloco).join(' ').split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.ceil(palavras / PALAVRAS_POR_MINUTO))
}
