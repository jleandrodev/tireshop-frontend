import { expect, test } from '@playwright/test'
import { conferirInvariantes } from './_invariantes'

// T-0213 · REQ-02-17 (ADR 0010): CA-02-10 — rota inexistente vira página de não encontrado, com
// status 404 e dentro do layout padrão; erro inesperado vira página de erro, com status 500.

test.describe('página de não encontrado e de erro', () => {
  test('CA-02-10: /nao-existe responde 404 e mostra "Página não encontrada" em um único H1', async ({
    page,
  }) => {
    const resposta = await page.goto('/nao-existe')

    expect(resposta?.status()).toBe(404)
    await expect(page.locator('h1')).toHaveCount(1)
    await expect(page.locator('h1')).toHaveText('Página não encontrada')
  })

  test('a página tem o cabeçalho e o rodapé do layout padrão', async ({ page }) => {
    await page.goto('/nao-existe')

    await expect(page.locator('header')).toBeVisible()
    await expect(page.locator('footer')).toBeVisible()
  })

  test('há um link para a Home e um para o WhatsApp', async ({ page }) => {
    await page.goto('/nao-existe')

    await expect(page.getByRole('link', { name: 'Voltar para a Home' })).toHaveAttribute(
      'href',
      '/',
    )
    await expect(page.locator('a[href^="https://wa.me/"]').first()).toBeVisible()
  })

  // T-1436 · REQ-14-06
  test('os ícones existem na 404: o sprite está no documento', async ({ page }) => {
    await page.goto('/nao-existe')

    await expect(page.locator('symbol#i-whatsapp')).toHaveCount(1)
    await expect(page.locator('symbol#i-instagram')).toHaveCount(1)
  })

  test('um 404 grande e decorativo, o botão, o filtro de pneus e o blog, nesta ordem', async ({
    page,
  }) => {
    await page.goto('/nao-existe')
    await page.waitForLoadState('networkidle')

    await expect(page.locator('.ts-404__codigo')).toHaveText('404')
    await expect(page.locator('.ts-404__codigo')).toHaveAttribute('aria-hidden', 'true')
    const posicoes = []
    for (const seletor of [
      '.ts-404__codigo',
      '.ts-404__topo .ts-btn',
      '.ts-404 [data-filtro]',
      '.ts-404 .ts-blog',
    ]) {
      const caixa = await page.locator(seletor).first().boundingBox()
      posicoes.push(caixa!.y)
    }
    expect(posicoes).toEqual([...posicoes].sort((a, b) => a - b))
  })

  test('a busca feita na 404 leva à categoria e a página de erro some', async ({ page }) => {
    await page.goto('/nao-existe')
    await page.waitForLoadState('networkidle')
    const filtro = page.locator('.ts-404 [data-filtro]')
    for (const [campo, valor] of [
      ['#m-largura', '225'],
      ['#m-altura', '45'],
      ['#m-aro', '17'],
    ] as const) {
      await expect(filtro.locator(campo)).toBeEnabled()
      // Por valor: o campo vazio mostra o mesmo número como exemplo, numa opção desabilitada.
      await filtro.locator(campo).selectOption({ value: valor })
    }

    await filtro.getByRole('button', { name: 'Buscar pneus' }).click()

    await expect(page).toHaveURL(/\/c\/225-45-r17/)
    await expect(page.locator('.ts-categoria h1')).toBeVisible()
    await expect(page.locator('.ts-404')).toHaveCount(0)
  })

  test('um erro 500 lançado por uma página de prova mostra "Algo deu errado" e responde 500', async ({
    page,
  }) => {
    const resposta = await page.goto('/_prova/erro')

    expect(resposta?.status()).toBe(500)
    // `#__nuxt`: em `nuxt dev`, um erro 500 também abre a sobreposição de depuração do Vite (a
    // lib "my-bad", fora de `#__nuxt`, com o próprio h1) — não existe em produção; o h1 da nossa
    // página é o que importa aqui (achado rodando contra `nuxt dev`, igual à T-0204/T-0211).
    await expect(page.locator('#__nuxt h1')).toHaveCount(1)
    await expect(page.locator('#__nuxt h1')).toHaveText('Algo deu errado')
  })

  test('conferirInvariantes(page) passa na página de não encontrado', async ({ page }) => {
    await page.goto('/nao-existe')
    await expect(conferirInvariantes(page)).resolves.toBeUndefined()
  })
})
