import { expect, test } from '@playwright/test'
import { carregarImagensPreguicosas, conferirInvariantes } from './_invariantes'

// T-1449 · REQ-14-16..REQ-14-18: a página /contato, no computador e no celular, contra o
// mock.

test.describe('contato (REQ-14-18)', () => {
  test('canais, formulário, lojas e perguntas vêm no HTML do servidor', async ({ page }) => {
    const resposta = await page.request.get('/contato')
    const html = await resposta.text()

    expect(resposta.status()).toBe(200)
    expect(resposta.headers()['cache-control']).toContain('s-maxage')
    for (const trecho of [
      'Fale com a gente do jeito que preferir',
      'wa.me/',
      'name="mensagem"',
      'Fale direto com uma loja',
      'TireShop tem loja física?',
      'FAQPage',
    ]) {
      expect(html).toContain(trecho)
    }
  })

  test('"Contato" do menu e "Fale conosco" do rodapé são internos', async ({ page }) => {
    await page.goto('/')

    await expect(page.locator('a', { hasText: /^\s*Contato\s*$/ }).first()).toHaveAttribute(
      'href',
      '/contato',
    )
    await expect(page.locator('footer a', { hasText: 'Fale conosco' })).toHaveAttribute(
      'href',
      '/contato',
    )
  })

  test('enviar o formulário mostra a confirmação, sem guardar nada no navegador', async ({
    page,
  }) => {
    await page.goto('/contato')
    await page.waitForLoadState('networkidle')
    const formulario = page.locator('.ts-fale__formulario')

    await formulario.getByRole('button', { name: 'Enviar mensagem' }).click()
    await expect(formulario.getByLabel('Nome', { exact: true })).toBeFocused()

    await formulario.getByLabel('Nome', { exact: true }).fill('Marina Exemplo')
    await formulario.getByLabel('E-mail', { exact: true }).fill('cliente@exemplo.com.br')
    await formulario.getByLabel('Telefone com DDD').fill('(41) 99999-0000')
    await formulario.getByLabel('Assunto').selectOption('pedido')
    await formulario.getByLabel('Número do pedido (opcional)').fill('TS-100377')
    await formulario.getByLabel('Mensagem').fill('Quando chega o meu pedido?')
    const pedido = page.waitForRequest('**/api/mock/contato')
    await formulario.getByRole('button', { name: 'Enviar mensagem' }).click()

    expect(JSON.parse((await pedido).postData() ?? '{}').telefone).toBe('41999990000')
    await expect(formulario.getByRole('status')).toContainText('Recebemos a sua mensagem')
    const guardado = await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]))
    expect(guardado).not.toContain('Marina')
  })

  test('invariantes de página', async ({ page }) => {
    const erros: string[] = []
    page.on('console', (m) => {
      if (/hydration/i.test(m.text())) erros.push(m.text())
    })
    await page.goto('/contato')
    await carregarImagensPreguicosas(page)

    await conferirInvariantes(page)
    expect(erros).toEqual([])
  })
})
