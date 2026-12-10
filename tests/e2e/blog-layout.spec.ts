import { expect, test, type Page } from '@playwright/test'

// T-2011 · REQ-20-02..REQ-20-08 (CA-20-02..CA-20-08): o layout novo do blog, com a barra lateral,
// a busca, as contagens e os blocos da home, nas rotas reais.

const PAGINAS = [
  '/blog',
  '/blog/categoria/pneus',
  '/blog/pneu-ressecado',
  '/blog/autor/tireshop',
  '/blog/autores',
]

async function abrir(page: Page, caminho: string): Promise<void> {
  await page.goto(caminho)
  await page.waitForLoadState('networkidle')
}

test.describe('blog: layout no computador', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'computador', 'layout de duas colunas: computador')
  })

  test('CA-20-02: a busca da barra lateral leva a /blog?busca= e filtra a lista', async ({
    page,
  }) => {
    await abrir(page, '/blog')
    const lateral = page.locator('aside.ts-blog-lateral')
    await lateral.getByRole('searchbox').fill('calibragem')
    await lateral.getByRole('button', { name: 'Buscar' }).click()
    await expect(page).toHaveURL(/\/blog\?busca=calibragem$/)
    await page.waitForLoadState('networkidle')

    await expect(page.getByRole('heading', { level: 2, name: /Resultados para/ })).toBeVisible()
    await expect(page.locator('section[aria-label="Artigo em destaque"]')).toHaveCount(0)
    await expect(page.locator('.ts-blog-icones__lista')).toHaveCount(0)
    // A busca olha o título e o resumo: cada card da lista mostra os dois.
    const cards = page.locator('.ts-blog-colunas__principal article.ts-blog-card')
    const quantos = await cards.count()
    expect(quantos).toBeGreaterThan(0)
    for (const texto of await cards.allInnerTexts()) {
      expect(texto.toLowerCase()).toContain('calibr')
    }
  })

  test('CA-20-02: a busca funciona direto pela URL, no HTML do servidor', async ({ request }) => {
    const resposta = await request.get('/blog?busca=calibragem')
    expect(resposta.ok()).toBe(true)
    const html = await resposta.text()
    expect(html).toContain('Resultados para')
    expect(html).not.toContain('aria-label="Artigo em destaque"')
  })

  test('CA-20-03: a barra lateral da categoria conta os artigos e marca a atual', async ({
    page,
  }) => {
    await abrir(page, '/blog/categoria/pneus')
    const links = page.locator('aside.ts-blog-lateral .ts-blog-categorias__link')
    expect(await links.count()).toBeGreaterThanOrEqual(6)
    for (const link of await links.all()) {
      await expect(link.locator('.ts-blog-contagem')).toHaveText(/^\d+/)
    }
    const atual = page.locator(
      'aside.ts-blog-lateral .ts-blog-categorias__link[aria-current="page"]',
    )
    await expect(atual).toHaveCount(1)
    await expect(atual).toContainText('Pneus')
  })

  test('CA-20-04: a home tem abertura, H1, mais lidos, ícones, seções e a barra lateral ao lado', async ({
    page,
  }) => {
    await abrir(page, '/blog')
    await expect(page.locator('section[aria-label="Artigo em destaque"]')).toBeVisible()
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    await expect(page.getByRole('heading', { level: 2, name: 'Mais lidos' }).first()).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Explore por categoria' })).toBeVisible()
    expect(await page.locator('.ts-blog-secao .ts-blog-ver-todos').count()).toBeGreaterThanOrEqual(
      2,
    )

    const principal = await page.locator('.ts-blog-colunas__principal').first().boundingBox()
    const lateral = await page.locator('aside.ts-blog-lateral').boundingBox()
    expect(principal && lateral).toBeTruthy()
    expect(lateral!.x).toBeGreaterThan(principal!.x + principal!.width - 1)
  })

  test('CA-20-05: a categoria tem selo, H1, total, mosaico, barra lateral e "Tudo sobre"', async ({
    page,
  }) => {
    await abrir(page, '/blog/categoria/pneus')
    const cabeca = page.locator('.ts-blog-cabeca-lista')
    await expect(cabeca.locator('.ts-blog-selo')).toHaveText('Categoria')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pneus')
    await expect(cabeca.locator('.ts-blog-cabeca-lista__total')).toHaveText(
      /\d+ artigos publicados/,
    )
    await expect(page.locator('.ts-blog-mosaico')).toBeVisible()
    await expect(page.locator('aside.ts-blog-lateral')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Tudo sobre Pneus' })).toBeVisible()
  })

  test('CA-20-06: no artigo, a barra lateral fica à vista ao rolar o texto', async ({ page }) => {
    await abrir(page, '/blog/pneu-ressecado')
    const texto = page.locator('.ts-artigo-pagina')
    const caixa = await texto.boundingBox()
    expect(caixa).toBeTruthy()
    await page.evaluate((y) => window.scrollTo(0, y), caixa!.y + caixa!.height / 2)
    await page.waitForTimeout(300)

    const fixa = page.locator('[data-lateral-fixa]')
    const posicao = await fixa.boundingBox()
    expect(posicao).toBeTruthy()
    expect(posicao!.y).toBeLessThan(900)
    expect(posicao!.y + posicao!.height).toBeGreaterThan(0)
    expect(posicao!.x).toBeGreaterThan(caixa!.x + caixa!.width - 1)
  })

  test('CA-20-07: o autor tem selo, H1, contagem e a barra lateral', async ({ page }) => {
    await abrir(page, '/blog/autor/tireshop')
    const cabeca = page.locator('.ts-blog-cabeca-lista')
    await expect(cabeca.locator('.ts-blog-selo')).toHaveText('Autor')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('TireShop')
    await expect(cabeca.locator('.ts-blog-cabeca-lista__total')).toHaveText(
      /\d+ artigos? publicados?/,
    )
    await expect(page.locator('aside.ts-blog-lateral')).toBeVisible()
    // A paginação tem estilo também fora da listagem de produtos (o CSS dela é global).
    await expect(page.locator('.ts-paginacao')).toHaveCSS('display', 'flex')
    await expect(page.locator('.ts-paginacao ol')).toHaveCSS('display', 'flex')
  })
})

test.describe('blog: layout no celular', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'celular', 'só em 390 px')
  })

  for (const caminho of PAGINAS) {
    test(`CA-20-08: ${caminho} põe a barra lateral depois do conteúdo, sem rolagem horizontal`, async ({
      page,
    }) => {
      await abrir(page, caminho)
      const largura = await page.evaluate(() => document.documentElement.scrollWidth)
      expect(largura).toBeLessThanOrEqual(390)

      const lateral = await page.locator('aside.ts-blog-lateral').boundingBox()
      const principal = await page.locator('.ts-blog-colunas__principal').first().boundingBox()
      expect(lateral && principal).toBeTruthy()
      expect(lateral!.y).toBeGreaterThanOrEqual(principal!.y + principal!.height - 1)
    })
  }
})
