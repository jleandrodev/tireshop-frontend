import type { ComparacaoStore } from '../../domain/portas'

// T-0808 · REQ-08-02 (ADR 0007, RNF-08): a escolha do Comparar na sessão do navegador, sob a chave
// `ts-comparar` (a mesma do protótipo, comparar.js). Só códigos de produto, como lista JSON; nunca
// `localStorage` (a escolha não sobrevive ao fechar o navegador, de propósito). No servidor não há
// `sessionStorage`: `ler()` é vazio e `gravar` não faz nada. Armazenamento bloqueado (o navegador
// lança ao acessar) ou conteúdo corrompido também valem como vazio — nunca derruba a página.
export const CHAVE_DA_COMPARACAO = 'ts-comparar'

type Armazenamento = Pick<Storage, 'getItem' | 'setItem'>

function sessaoDoNavegador(): Armazenamento | undefined {
  return typeof sessionStorage === 'undefined' ? undefined : sessionStorage
}

function ehListaDeCodigos(valor: unknown): valor is string[] {
  return Array.isArray(valor) && valor.every((item) => typeof item === 'string')
}

/** `armazenamento` é só para teste; a aplicação usa o `sessionStorage` do navegador. */
export function criarComparacaoSessionStore(
  armazenamento: () => Armazenamento | undefined = sessaoDoNavegador,
): ComparacaoStore {
  return {
    ler: () => {
      try {
        const texto = armazenamento()?.getItem(CHAVE_DA_COMPARACAO)
        if (!texto) return []
        const valor: unknown = JSON.parse(texto)
        return ehListaDeCodigos(valor) ? valor : []
      } catch {
        return []
      }
    },
    gravar: (ids) => {
      try {
        armazenamento()?.setItem(CHAVE_DA_COMPARACAO, JSON.stringify([...ids]))
      } catch {
        // Sessão cheia ou bloqueada: a escolha continua na URL.
      }
    },
  }
}
