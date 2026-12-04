// T-1313 · REQ-13-13: a lista de contextos e o limite de cobertura de cada um, num lugar só (o
// vitest.config.ts, o resumo do CI e tests/infra/cobertura.spec.ts leem daqui).
export const CONTEXTOS = [
  'shared',
  'catalogo',
  'carrinho',
  'entrega',
  'lojas',
  'conteudo',
  'avaliacoes',
  'relacionamento',
  'conta',
  'blog',
] as const

export const CAMADAS_COBERTAS = ['domain', 'application'] as const

export const LIMITE = { statements: 90, branches: 90, functions: 90, lines: 90 } as const

/** Um limite por contexto e camada: um contexto abaixo reprova, mesmo com a média acima. */
export function limitesPorContexto(): Record<string, typeof LIMITE> {
  return Object.fromEntries(
    CONTEXTOS.flatMap((contexto) =>
      CAMADAS_COBERTAS.map((camada) => [`layers/${contexto}/${camada}/**`, LIMITE]),
    ),
  )
}

/** Fora da conta: testes, fábricas, falsos e a API pública de cada contexto (só reexporta). */
export const FORA_DA_COBERTURA = [
  'layers/**/*.spec.ts',
  'layers/*/index.ts',
  'layers/**/__fabricas__/**',
  'layers/**/__falsos__/**',
]
