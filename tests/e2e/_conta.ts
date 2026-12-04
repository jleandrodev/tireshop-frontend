import { expect, type Page } from '@playwright/test'
import { urlDaApi } from './_api'

// T-1439: preparar a sessão da conta direto na API do mock (o cookie fica no contexto da página).
export const DEMONSTRACAO = { email: 'cliente@exemplo.com.br', senha: 'Tireshop@123' }

export async function entrarNaDemonstracao(page: Page): Promise<void> {
  const resposta = await page.request.post(urlDaApi('/conta/sessao'), { data: DEMONSTRACAO })
  expect(resposta.status()).toBe(200)
}
