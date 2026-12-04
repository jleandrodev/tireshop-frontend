import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { blocosDeJsonLd, canonicas, niveisDeTitulo } from './_html'
import { carregarImagensPreguicosas, conferirInvariantes } from './_invariantes'

// T-1626 · REQ-16-01..REQ-16-08 (CA-16-01..CA-16-08): o blog de ponta a ponta.

const ARTIGO = '/blog/pneu-ressecado'
const REGRAS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']
const NOME = 'Joana Prova'
const EMAIL = 'joana.prova@exemplo.com'

async function abrir(page: Page, caminho: string): Promise<void> {
  await page.goto(caminho)
  await page.waitForLoadState('networkidle')
}

test.describe('blog: servidor', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'computador', 'pedidos HTTP: uma vez basta')
  })

  test('CA-16-06: o HTML do servidor do artigo tem BlogPosting com autor e datas, e as migalhas', async ({
    request,
  }) => {
    const html = await (await request.get(ARTIGO)).text()
    const blocos = blocosDeJsonLd(html).map((texto) => JSON.parse(texto) as Record<string, unknown>)
    const artigo = blocos.find((bloco) => bloco['@type'] === 'BlogPosting')

    expect(niveisDeTitulo(html).filter((nivel) => nivel === 1)).toHaveLength(1)
    expect(artigo).toMatchObject({
      author: { name: 'TireShop' },
      datePublished: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      dateModified: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
    })
    expect(blocos.map((bloco) => bloco['@type'])).toContain('BreadcrumbList')
    // As avaliações do mock são exemplos: aparecem na tela e não são marcadas.
    expect(artigo).not.toHaveProperty('aggregateRating')
    expect(artigo).not.toHaveProperty('comment')
    expect(html).toContain('Avaliações de exemplo')
  })

  test('a página 2 tem canônica própria', async ({ request }) => {
    const html = await (await request.get('/blog?pagina=2')).text()

    expect(canonicas(html)[0]).toMatch(/\/blog\?pagina=2$/)
  })

  for (const caminho of [
    '/blog/nao-existe',
    '/blog/categoria/nao-existe',
    '/blog/autor/nao-existe',
  ]) {
    test(`${caminho} responde 404`, async ({ request }) => {
      expect((await request.get(caminho)).status()).toBe(404)
    })
  }

  for (const [antiga, nova] of [
    ['/Blog/pneu-ressecado?utm_source=x', '/blog/pneu-ressecado?utm_source=x'],
    ['/Blog?pg=2', '/blog?pagina=2'],
    ['/Blog/Categoria/pneus', '/blog/categoria/pneus'],
    ['/autor/tireshop', '/blog/autor/tireshop'],
  ] as const) {
    test(`CA-16-07: ${antiga} responde 301 para ${nova}`, async ({ request }) => {
      const resposta = await request.get(antiga, { maxRedirects: 0 })

      expect(resposta.status()).toBe(301)
      expect(resposta.headers()['location']).toBe(nova)
    })
  }

  test('/blog não redireciona para si', async ({ request }) => {
    expect((await request.get('/blog', { maxRedirects: 0 })).status()).toBe(200)
  })
})

test('CA-16-01: a home do blog tem um H1, destaque, recentes, categorias e autores', async ({
  page,
}) => {
  await abrir(page, '/blog')

  await expect(page.locator('h1')).toHaveCount(1)
  await expect(page.locator('section[aria-label="Artigo em destaque"] article')).toHaveCount(1)
  await expect(page.getByRole('heading', { name: 'Artigos recentes' })).toBeVisible()
  await expect(page.locator('a[href="/blog/categoria/pneus"]').first()).toBeVisible()
  await expect(page.getByRole('link', { name: 'Conheça quem escreve' })).toBeVisible()
})

test('a paginação da home do blog leva à página 2 sem perder o H1', async ({ page }) => {
  await abrir(page, '/blog')

  await page.getByRole('link', { name: '2', exact: true }).click()

  await expect(page).toHaveURL(/\/blog\?pagina=2$/)
  await expect(page.locator('h1')).toHaveCount(1)
  await expect(page.locator('section[aria-label="Artigo em destaque"]')).toHaveCount(0)
})

test('CA-16-02: a categoria tem H1, migalhas e artigos', async ({ page }) => {
  await abrir(page, '/blog/categoria/pneus')

  await expect(page.locator('h1')).toHaveText('Pneus')
  await expect(page.locator('.ts-migalhas li')).toHaveText([/Home/, /Blog/, /Pneus/])
  const categorias = await page.locator('main article .ts-blog-card__categoria').allInnerTexts()
  expect(categorias.length).toBeGreaterThan(0)
  expect(new Set(categorias.map((nome) => nome.trim()))).toEqual(new Set(['Pneus']))
})

test('CA-16-03: o sumário leva à seção, e o card do autor leva à página dele', async ({
  page,
}, testInfo) => {
  await abrir(page, ARTIGO)
  if (testInfo.project.name === 'celular') {
    await page.getByRole('button', { name: /Mostrar as \d+ seções/ }).click()
  }

  const item = page.locator('.ts-blog-sumario a').nth(2)
  const ancora = (await item.getAttribute('href'))!
  await item.click()
  await expect(page.locator(ancora)).toBeInViewport()

  await page.locator('.ts-blog-autor a[rel="author"]').click()
  await expect(page).toHaveURL(/\/blog\/autor\/tireshop$/)
  await expect(page.locator('h1')).toHaveText('TireShop')
})

test('CA-16-04: a avaliação vai para moderação, e nada fica no navegador', async ({ page }) => {
  const enderecos: string[] = []
  page.on('request', (pedido) => enderecos.push(pedido.url()))
  await abrir(page, ARTIGO)

  const formulario = page.locator('.ts-blog-avaliacoes__enviar')
  await formulario.locator('.ts-blog-nota__opcao').nth(3).click()
  await formulario.getByLabel('Nome').fill(NOME)
  await formulario.getByLabel('E-mail (não é publicado)').fill(EMAIL)
  await formulario.getByRole('button', { name: 'Enviar avaliação' }).click()

  await expect(formulario.getByRole('status')).toContainText('moderação')
  const guardado = await page.evaluate(() =>
    JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie]),
  )
  expect(guardado).not.toMatch(/Joana|joana\.prova/)
  expect(enderecos.join('\n')).not.toMatch(/Joana|joana\.prova/)
})

test('CA-16-05: sem nota, o erro aparece no campo e nada é enviado', async ({ page }) => {
  const envios: string[] = []
  page.on('request', (pedido) => {
    if (pedido.method() === 'POST') envios.push(pedido.url())
  })
  await abrir(page, ARTIGO)

  const formulario = page.locator('.ts-blog-avaliacoes__enviar')
  await formulario.getByLabel('Nome').fill(NOME)
  await formulario.getByLabel('E-mail (não é publicado)').fill(EMAIL)
  await formulario.getByRole('button', { name: 'Enviar avaliação' }).click()

  await expect(formulario.locator('.ts-blog-nota__erro')).toBeVisible()
  await expect(formulario.getByLabel('Nome')).toHaveValue(NOME)
  expect(envios).toEqual([])
})

test('"Ver mais avaliações" completa a lista', async ({ page }) => {
  await abrir(page, ARTIGO)
  const itens = page.locator('.ts-blog-avaliacoes__lista > li')
  await expect(itens).toHaveCount(5)

  await page.getByRole('button', { name: /Ver mais avaliações/ }).click()

  await expect(itens).toHaveCount(7)
})

test('a falha das avaliações não leva o artigo junto', async ({ page }) => {
  await abrir(page, `${ARTIGO}?_falha_avaliacoes=500`)

  await expect(page.locator('h1')).toContainText('Pneu ressecado')
  await expect(page.locator('#avaliacoes').getByRole('button', { name: /Tentar/ })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Enviar avaliação' })).toBeVisible()
})

test('a falha da lista de artigos não derruba a home do blog', async ({ page }) => {
  await abrir(page, '/blog?_falha_blog=500')

  await expect(page.locator('h1')).toHaveCount(1)
  await expect(page.getByRole('button', { name: /Tentar/ })).toBeVisible()
})

test('CA-16-08: o menu leva ao blog, na mesma aba', async ({ page }, testInfo) => {
  await abrir(page, '/')

  if (testInfo.project.name === 'celular') {
    await page.getByRole('button', { name: 'Abrir menu' }).click()
    await page
      .getByRole('dialog', { name: 'Menu' })
      .getByRole('link', { name: 'Blog', exact: true })
      .first()
      .click()
  } else {
    await page.locator('.ts-nav').getByRole('link', { name: 'Blog', exact: true }).click()
  }

  await expect(page).toHaveURL(/\/blog$/)
  expect(page.context().pages()).toHaveLength(1)
})

test('CA-16-08: a Home e o rodapé levam ao blog', async ({ page }) => {
  await abrir(page, '/')

  await expect(page.locator('footer.ts-rodape a', { hasText: /^Blog$/ })).toHaveAttribute(
    'href',
    '/blog',
  )
  await page.getByRole('link', { name: 'Ver todos os artigos' }).click()
  await expect(page).toHaveURL(/\/blog$/)
})

for (const caminho of [
  '/blog',
  '/blog/categoria/pneus',
  ARTIGO,
  '/blog/autores',
  '/blog/autor/tireshop',
]) {
  test(`${caminho} passa nos invariantes e no axe`, async ({ page }) => {
    test.slow()
    await abrir(page, caminho)
    await carregarImagensPreguicosas(page)

    await conferirInvariantes(page)
    const axe = await new AxeBuilder({ page })
      .options({ iframes: false, runOnly: { type: 'tag', values: REGRAS } })
      .analyze()
    expect(axe.violations.map((violacao) => violacao.id)).toEqual([])
  })
}
