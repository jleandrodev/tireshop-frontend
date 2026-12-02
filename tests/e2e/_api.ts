// T-1312 · REQ-13-11 (ADR 0003): a base da API que os testes chamam direto (preparar o carrinho, ler
// uma lista do contrato). Com a suíte normal, é o mock interno da própria aplicação; com
// `pnpm test:e2e:backend-externo`, o backend falso em outra porta (playwright.config.ts). Os
// testes não mudam: só a variável.
export const API_BASE = process.env.E2E_API_BASE ?? '/api/mock'

export function urlDaApi(caminho: string): string {
  return `${API_BASE}${caminho}`
}
