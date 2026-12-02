import type { Metadados, Robots } from './metadados'
import { robotsDaPagina } from './robots'

// T-1302 · REQ-13-02, REQ-13-01 (ADR 0011): o único lugar que decide o que vai no `<head>` de uma
// página a partir dos `Metadados` (as funções `metadadosDa*` de cada contexto). O `robots` passa
// por `robotsDaPagina` (ambiente); sem metadados (a API falhou, ou é a página de erro), sai só o
// título padrão, sem canônica e sem JSON-LD, e a página não é indexada.

export type CabecaDaPagina = {
  readonly titulo: string
  readonly descricao: string | undefined
  readonly robots: Robots
  readonly canonica: string | undefined
  /** Cada bloco já serializado, pronto para `<script type="application/ld+json">`. */
  readonly jsonLd: readonly string[]
}

/** `<` vira `<`: um texto vindo da API com `</script>` não fecha o bloco antes da hora. O JSON
 *  continua o mesmo para quem o lê (o escape é válido dentro de string JSON). */
export function serializarJsonLd(bloco: unknown): string {
  return JSON.stringify(bloco).replace(/</g, '\\u003c')
}

export function cabecaDaPagina(
  metadados: Metadados | null | undefined,
  opcoes: { readonly indexavel: boolean; readonly tituloPadrao: string },
): CabecaDaPagina {
  if (!metadados) {
    return {
      titulo: opcoes.tituloPadrao,
      descricao: undefined,
      robots: robotsDaPagina('noindex, follow', opcoes),
      canonica: undefined,
      jsonLd: [],
    }
  }
  return {
    titulo: metadados.titulo,
    descricao: metadados.descricao,
    robots: robotsDaPagina(metadados.robots, opcoes),
    canonica: metadados.canonica,
    jsonLd: metadados.jsonLd.map(serializarJsonLd),
  }
}
