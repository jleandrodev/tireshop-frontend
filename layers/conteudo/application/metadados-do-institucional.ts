import { breadcrumbList, rotas, type Metadados, type Migalha } from '#layers/shared'
import type { Institucional } from '../domain/institucional'

// T-1103 · REQ-11-11 (ADR 0011): função pura, como `metadadosDaPolitica` (T-1004). Título e
// descrição de `seo`, canônica `rotas.sobreNos()` e só o `BreadcrumbList` (sem `VideoObject`:
// Pendências do módulo 11).
export type MetadadosDoInstitucional = {
  readonly metadados: Metadados
  /** Sem a Home: o componente `Migalhas` a acrescenta. */
  readonly migalhas: readonly Migalha[]
}

export const MIGALHAS_DO_SOBRE_NOS: readonly Migalha[] = [{ rotulo: 'Sobre nós', href: null }]

export function metadadosDoInstitucional(
  institucional: Institucional,
  origem: string,
): MetadadosDoInstitucional {
  return {
    migalhas: MIGALHAS_DO_SOBRE_NOS,
    metadados: {
      titulo: institucional.seo.titulo,
      descricao: institucional.seo.descricao,
      canonica: `${origem}${rotas.sobreNos()}`,
      robots: 'index, follow',
      jsonLd: [
        breadcrumbList([{ rotulo: 'Home', href: rotas.home() }, ...MIGALHAS_DO_SOBRE_NOS], origem),
      ],
    },
  }
}
