import { breadcrumbList, rotas, type Metadados, type Migalha } from '#layers/shared'

// T-0814 · REQ-08-16 (ADR 0011): os metadados da página Comparar — função pura; a página aplica com
// `useSeoMeta`/`useHead`. A canônica é sempre `/comparar`, sem `?p`; com `?p`, a página leva
// `noindex, follow` (cada combinação de pneus não é uma página para o buscador — premissa nossa, a
// validar com a liveSEO). As migalhas são as do protótipo: Home › Comparar pneus.
export const TITULO_DO_COMPARAR = 'Comparar pneus | TireShop'
export const DESCRICAO_DO_COMPARAR =
  'Compare de 2 a 4 pneus lado a lado: preço final, frete, índices de carga e velocidade, ficha técnica, nota dos clientes e etiqueta do INMETRO.'

/** Sem a Home: o componente `Migalhas` a acrescenta. */
export const MIGALHAS_DO_COMPARAR: readonly Migalha[] = [{ rotulo: 'Comparar pneus', href: null }]

export function metadadosDoComparar(opcoes: { origem: string; comEscolha: boolean }): Metadados {
  return {
    titulo: TITULO_DO_COMPARAR,
    descricao: DESCRICAO_DO_COMPARAR,
    canonica: `${opcoes.origem}${rotas.comparar()}`,
    robots: opcoes.comEscolha ? 'noindex, follow' : 'index, follow',
    jsonLd: [
      breadcrumbList(
        [{ rotulo: 'Home', href: rotas.home() }, ...MIGALHAS_DO_COMPARAR],
        opcoes.origem,
      ),
    ],
  }
}
