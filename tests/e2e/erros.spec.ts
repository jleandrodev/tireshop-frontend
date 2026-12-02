import { expect, test, type Page } from '@playwright/test'
import { conferirInvariantes } from './_invariantes'

// T-1301 · REQ-13-10 (ADR 0010): a página de não encontrado e a de erro valem para todo tipo de
// rota. Complementa tests/e2e/nao-encontrado.spec.ts (T-0213), que continua como está.
//
// `#__nuxt`: em `nuxt dev`, um erro 500 também abre a sobreposição de depuração do Vite (fora de
// `#__nuxt`, com pilha e o próprio h1) — ela não existe em produção. O que se confere aqui é a
// nossa página.

const NAO_ENCONTRADAS = [
  '/isto-nao-existe',
  '/c/categoria-inexistente',
  '/p/999999/pneu-inexistente',
  '/ajuda/politica-inexistente',
  '/lojas/florianopolis',
]

const RECURSO_COM_FALHA = '/_prova/recurso-principal?_falha=500'

function pagina(page: Page) {
  return page.locator('#__nuxt')
}

test.describe('página de não encontrado (404)', () => {
  test('CA-13-09: /isto-nao-existe responde 404, com o H1 e links para a Home e o WhatsApp', async ({
    page,
  }) => {
    const resposta = await page.goto('/isto-nao-existe')

    expect(resposta?.status()).toBe(404)
    await expect(page.locator('h1')).toHaveCount(1)
    await expect(page.locator('h1')).toHaveText('Página não encontrada')
    await expect(page.getByRole('link', { name: 'Voltar para a Home' })).toHaveAttribute(
      'href',
      '/',
    )
    await expect(page.locator('a[href^="https://wa.me/"]').first()).toBeAttached()
  })

  for (const caminho of NAO_ENCONTRADAS.slice(1)) {
    test(`${caminho} responde 404 com a mesma página`, async ({ page }) => {
      const resposta = await page.goto(caminho)

      expect(resposta?.status()).toBe(404)
      await expect(page.locator('h1')).toHaveCount(1)
      await expect(page.locator('h1')).toHaveText('Página não encontrada')
      await expect(page.getByRole('link', { name: 'Voltar para a Home' })).toBeVisible()
    })
  }

  test('o 404 de /lojas/florianopolis usa a página do site (cabeçalho e rodapé do e-commerce)', async ({
    page,
  }) => {
    await page.goto('/lojas/florianopolis')

    await expect(page.locator('header.ts-header')).toBeVisible()
    await expect(page.locator('footer.ts-rodape')).toBeVisible()
    await expect(page.locator('.ts-loja-header')).toHaveCount(0)
  })
})

test.describe('página de erro (500)', () => {
  test('com ?_falha=500 no recurso principal, responde 500 com "Algo deu errado", "Tentar de novo" e a Home', async ({
    page,
  }) => {
    const resposta = await page.goto(RECURSO_COM_FALHA)

    expect(resposta?.status()).toBe(500)
    await expect(pagina(page).locator('h1')).toHaveCount(1)
    await expect(pagina(page).locator('h1')).toHaveText('Algo deu errado')
    const tentar = pagina(page).getByRole('button', { name: 'Tentar de novo' })
    await expect(tentar).toBeVisible()
    // Variante de contorno (ADR 0006): o verde de ação é só de seguir, comprar e confirmar.
    await expect(tentar).toHaveClass(/ts-btn--outline/)
    await expect(pagina(page).getByRole('link', { name: 'Voltar para a Home' })).toHaveAttribute(
      'href',
      '/',
    )
  })

  test('"Tentar de novo" pede a mesma rota outra vez', async ({ page }) => {
    await page.goto(RECURSO_COM_FALHA)
    await page.waitForLoadState('networkidle')

    const novoPedido = page.waitForRequest(
      (pedido) => pedido.url().includes('/navegacao') && pedido.url().includes('_falha=500'),
    )
    await pagina(page).getByRole('button', { name: 'Tentar de novo' }).click()
    await novoPedido
  })

  test('não mostra pilha de execução, nome de arquivo nem o caminho do campo de um ErroDeContrato', async ({
    page,
  }) => {
    const resposta = await page.goto('/_prova/recurso-principal?_contrato=quebrado')
    expect(resposta?.status()).toBe(500)

    const texto = await pagina(page).innerText()
    expect(texto).toContain('Algo deu errado')
    expect(texto).not.toMatch(/\bat\s+\S+\s+\(/) // linha de pilha ("at fn (arquivo:1:2)")
    expect(texto).not.toMatch(/\.(ts|vue|mjs|js):\d+/)
    expect(texto).not.toContain('campoQueNaoExiste')
    expect(texto).not.toContain('ErroDeContrato')
    expect(texto).not.toContain('/navegacao')
  })
})

test.describe('as duas páginas, para SEO e em versão mínima', () => {
  for (const caminho of ['/isto-nao-existe', RECURSO_COM_FALHA]) {
    test(`${caminho} leva noindex e não tem canônica`, async ({ request }) => {
      const resposta = await request.get(caminho)
      const html = await resposta.text()

      expect(html).toMatch(/<meta[^>]+name="robots"[^>]+content="noindex[^"]*"/)
      expect(html).not.toMatch(/rel="canonical"/)
    })
  }

  test('com a navegação também falhando, a página de erro abre com o logo e o link da Home', async ({
    page,
  }) => {
    const resposta = await page.goto('/isto-nao-existe?_falha_navegacao=500')

    expect(resposta?.status()).toBe(404)
    await expect(page.locator('h1')).toHaveText('Página não encontrada')
    await expect(page.getByRole('link', { name: 'TireShop, página inicial' })).toHaveAttribute(
      'href',
      '/',
    )
    await expect(page.getByRole('link', { name: 'Voltar para a Home' })).toBeVisible()
  })
})

test.describe('invariantes', () => {
  test('conferirInvariantes passa na página de não encontrado', async ({ page }) => {
    test.slow()
    await page.goto('/isto-nao-existe')
    await page.waitForLoadState('networkidle')
    await expect(conferirInvariantes(page)).resolves.toBeUndefined()
  })

  test('conferirInvariantes passa na página de erro', async ({ page }) => {
    test.slow()
    await page.goto(RECURSO_COM_FALHA)
    await page.waitForLoadState('networkidle')
    // A sobreposição de erro do `nuxt dev` (`<nuxt-error-overlay>`, com h1 próprio, e o selo
    // `<nuxt-error-overlay-badge>`, com botões de 24 px, fora de `#__nuxt`) não existe em produção:
    // a primeira sai e o selo, que volta se for removido, fica escondido; a conferência vê só a
    // página, como no `verify.py`.
    const sobreposicao = page.locator('nuxt-error-overlay')
    await page.addStyleTag({
      content: 'nuxt-error-overlay, nuxt-error-overlay-badge { display: none !important; }',
    })
    await expect(async () => {
      await sobreposicao.evaluateAll((elementos) => elementos.forEach((el) => el.remove()))
      await page.waitForTimeout(500)
      await expect(sobreposicao).toHaveCount(0, { timeout: 100 })
    }).toPass({ timeout: 20_000 })
    await expect(conferirInvariantes(page)).resolves.toBeUndefined()
  })
})
