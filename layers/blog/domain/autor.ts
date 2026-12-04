import type { Imagem } from '#layers/shared'

// T-1604 · REQ-16-04 (docs/domain/blog.md): quem assina um artigo. Tipos simples, sem invariante
// própria (o contrato já garante a forma). Credencial, bio e foto podem faltar.
export type TipoDeAutor = 'pessoa' | 'organizacao'

export type AutorResumo = {
  readonly slug: string
  readonly nome: string
  readonly tipo: TipoDeAutor
  readonly foto: Imagem | null
}

export type Autor = AutorResumo & {
  readonly credencial: string | null
  readonly bio: string | null
  readonly totalDeArtigos: number
}

/** "TS" para "TireShop Suporte": o que aparece no lugar da foto que falta. */
export function iniciaisDoAutor(nome: string): string {
  return nome
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte.charAt(0).toUpperCase())
    .join('')
}
