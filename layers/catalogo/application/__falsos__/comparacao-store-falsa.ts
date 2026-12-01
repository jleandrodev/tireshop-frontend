import type { ComparacaoStore } from '../../domain/portas'

// T-0810 (docs/testing.md, "Portas falsas"): a sessão do navegador em memória, para `useComparacao`
// testar sem `sessionStorage` (os testes de `ui/` não podem importar `adapters/`). Guarda o que foi
// gravado, na ordem.
export type ComparacaoStoreFalsa = ComparacaoStore & {
  readonly gravacoes: (readonly string[])[]
}

export function criarComparacaoStoreFalsa(inicial: readonly string[] = []): ComparacaoStoreFalsa {
  let atual: readonly string[] = [...inicial]
  const gravacoes: (readonly string[])[] = []
  return {
    gravacoes,
    ler: () => [...atual],
    gravar: (ids) => {
      atual = [...ids]
      gravacoes.push([...ids])
    },
  }
}
