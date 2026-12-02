import { blocosDeJsonLd } from './_html'

// T-1305 · REQ-13-03: os blocos de JSON-LD do HTML do servidor, já lidos e conferidos na forma
// mínima (JSON válido, `@context` de schema.org e `@type`). Quem falha aqui é o bloco, com o texto
// dele na mensagem.

export type BlocoJsonLd = { '@context': string; '@type': string } & Record<string, unknown>

export function lerJsonLd(html: string): BlocoJsonLd[] {
  return blocosDeJsonLd(html).map((texto) => {
    let bloco: unknown
    try {
      bloco = JSON.parse(texto)
    } catch {
      throw new Error(`JSON-LD inválido: ${texto.slice(0, 120)}`)
    }
    const objeto = bloco as Partial<BlocoJsonLd>
    if (typeof objeto !== 'object' || objeto === null || Array.isArray(objeto)) {
      throw new Error(`JSON-LD não é um objeto: ${texto.slice(0, 120)}`)
    }
    if (!/^https?:\/\/schema\.org\/?$/.test(String(objeto['@context']))) {
      throw new Error(`JSON-LD sem @context de schema.org: ${texto.slice(0, 120)}`)
    }
    if (typeof objeto['@type'] !== 'string' || objeto['@type'] === '') {
      throw new Error(`JSON-LD sem @type: ${texto.slice(0, 120)}`)
    }
    return objeto as BlocoJsonLd
  })
}

export function doTipo(blocos: readonly BlocoJsonLd[], tipo: string): BlocoJsonLd | undefined {
  return blocos.find((bloco) => bloco['@type'] === tipo)
}

/** Os rótulos das migalhas da tela (`<nav class="ts-migalhas">`), na ordem. */
export function migalhasDaTela(html: string): string[] {
  const nav = html.match(/<nav\b[^>]*class="ts-migalhas"[^>]*>([\s\S]*?)<\/nav>/)
  if (!nav) return []
  return [...nav[1]!.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map((m) =>
    m[1]!
      .replace(/<[^>]+>/g, '')
      .replace(/&amp;/g, '&')
      .replace(/\s+/g, ' ')
      .trim(),
  )
}
