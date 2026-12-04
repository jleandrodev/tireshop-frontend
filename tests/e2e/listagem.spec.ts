import { expect, test } from '@playwright/test'
import { conferirInvariantes } from './_invariantes'

// T-0316 · REQ-03-01, REQ-03-02, REQ-03-10, REQ-03-12, REQ-03-13, REQ-03-14, REQ-03-16: a página
// da categoria (`/c/[slug]`), contra o mock — `_base/produtos.json` tem 26 produtos em
// "pneus-para-carros" (24 no aro 17; 14 no aro 17 + Hankook/Fortune — T-0311).

test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== 'computador', 'só roda no projeto computador (1440px)')
})

test.describe('página da categoria: computador', () => {
  test('CA-03-01: H1, contagem, 12 cards em 3 colunas e Aro como primeira faceta', async ({
    page,
  }) => {
    await page.goto('/c/pneus-para-carros')
    await page.waitForLoadState('networkidle')

    await expect(page.locator('h1')).toHaveText('Pneus para carros')
    await expect(page.locator('.ts-categoria__contagem')).toHaveText('26 pneus · página 1 de 3')
    await expect(page.locator('.ts-card')).toHaveCount(12)

    const grade = page.locator('.ts-grade-produtos')
    const colunas = await grade.evaluate(
      (el) => getComputedStyle(el).gridTemplateColumns.split(' ').length,
    )
    expect(colunas).toBe(3)

    const primeiraLegend = page.locator('.ts-categoria__lateral .ts-filtros__grupo legend').first()
    await expect(primeiraLegend).toHaveText('Aro')
  })

  // T-1432/T-1434 · REQ-14-02, REQ-14-04
  test('a primeira dobra: ícone no H1, arte à esquerda do filtro e ícones nas abas', async ({
    page,
  }) => {
    await page.goto('/c/pneus-para-carros')
    await page.waitForLoadState('networkidle')

    await expect(page.locator('.ts-categoria__icone use')).toHaveAttribute(
      'href',
      '#i-mdi-car-side',
    )
    await expect(page.locator('.ts-categoria__filtro .ts-abas__aba svg')).toHaveCount(3)
    const arte = (await page.locator('.ts-categoria__arte').boundingBox())!
    const filtro = (await page.locator('.ts-categoria__filtro').boundingBox())!
    expect(arte.x).toBeLessThan(filtro.x)
    expect(arte.y).toBeLessThan(filtro.y + filtro.height)
    await expect(page.locator('.ts-categoria__arte img')).toHaveAttribute('fetchpriority', 'high')
    // "Ordenar por" na mesma linha do campo, como no protótipo.
    const rotulo = (await page
      .locator('.ts-categoria__principal .ts-ordenacao label')
      .boundingBox())!
    const campo = (await page
      .locator('.ts-categoria__principal .ts-ordenacao select')
      .boundingBox())!
    expect(rotulo.x + rotulo.width).toBeLessThanOrEqual(campo.x)
  })

  test('depois da vitrine: o texto de apoio numa seção cinza própria e o FAQ com o WhatsApp', async ({
    page,
  }) => {
    await page.goto('/c/pneus-para-carros')
    await page.waitForLoadState('networkidle')

    await expect(page.locator('.ts-categoria .ts-seo')).toHaveCount(0)
    const apoio = page.locator('section.ts-secao--cinza', { has: page.locator('.ts-seo') })
    await expect(apoio).toHaveCount(1)
    const vitrine = (await page.locator('.ts-categoria__layout').boundingBox())!
    const caixaDoApoio = (await apoio.boundingBox())!
    expect(caixaDoApoio.y - (vitrine.y + vitrine.height)).toBeGreaterThanOrEqual(24)
    const faq = page.locator('#faq')
    await expect(faq.locator('h2')).toHaveText('Perguntas frequentes')
    await expect(faq.locator('.ts-faq__item')).toHaveCount(7)
    await expect(faq.locator('a.ts-btn--whatsapp')).toHaveAttribute('href', /wa\.me/)
  })

  test('a barra de topo rola com a página e a lateral fixa fica abaixo do cabeçalho', async ({
    page,
  }) => {
    await page.goto('/c/pneus-para-carros')
    await page.waitForLoadState('networkidle')
    await expect(page.locator('header .ts-topbar')).toHaveCount(0)
    // Newsletter do rodapé: cada campo ocupa a própria coluna, como no protótipo.
    const coluna = (await page.locator('.ts-news > div').first().boundingBox())!
    const email = (await page.locator('.ts-news input[type="email"]').boundingBox())!
    expect(Math.abs(coluna.width - email.width)).toBeLessThanOrEqual(1)

    await page.locator('.ts-card').nth(9).scrollIntoViewIfNeeded()
    const cabecalho = (await page.locator('header.ts-header').boundingBox())!
    const lateral = (await page.locator('.ts-categoria__lateral .ts-filtros').boundingBox())!
    expect(lateral.y).toBeGreaterThanOrEqual(cabecalho.y + cabecalho.height - 1)
  })

  test('CA-03-02: marcar "Aro 17" filtra, atualiza a URL e a contagem', async ({ page }) => {
    await page.goto('/c/pneus-para-carros')
    await page.waitForLoadState('networkidle')

    // `.ts-categoria__lateral`: no computador, o painel do celular (T-0317) também existe no
    // DOM (só escondido por CSS) — sem este escopo, o mesmo rótulo casa com os dois painéis.
    await page
      .locator('.ts-categoria__lateral .ts-filtros__opcao', { hasText: 'Aro 17' })
      .locator('input')
      .check()
    await page.waitForLoadState('networkidle')

    await expect(page).toHaveURL(/aro=17/)
    await expect(page.locator('.ts-categoria__contagem')).toHaveText('24 pneus · página 1 de 2')
    for (const nome of await page.locator('.ts-card__nome').allTextContents()) {
      expect(nome).toMatch(/R17\b/)
    }
  })

  test('CA-03-03: combinar Hankook e Fortune com aro 17 (OU entre marcas)', async ({ page }) => {
    await page.goto('/c/pneus-para-carros?aro=17')
    await page.waitForLoadState('networkidle')

    await page
      .locator('.ts-categoria__lateral .ts-filtros__opcao', { hasText: 'Hankook' })
      .locator('input')
      .check()
    await page.waitForLoadState('networkidle')
    await page
      .locator('.ts-categoria__lateral .ts-filtros__opcao', { hasText: 'Fortune' })
      .locator('input')
      .check()
    await page.waitForLoadState('networkidle')

    await expect(page).toHaveURL(/marca=hankook/)
    await expect(page).toHaveURL(/marca=fortune/)
    await expect(page.locator('.ts-categoria__contagem')).toHaveText('14 pneus · página 1 de 2')
  })

  test('CA-03-04: a URL compartilhável já chega filtrada e ordenada, sem JavaScript', async ({
    request,
  }) => {
    const resposta = await request.get('/c/pneus-para-carros?aro=17&ordem=menor_preco')
    const html = await resposta.text()

    expect(resposta.status()).toBe(200)
    expect(html).toContain('24 pneus')
    expect(html).toMatch(/<input[^>]*value="17"[^>]*checked/)
  })

  test('CA-03-07: filtro sem resultado mostra "Nenhum pneu com esses filtros" e some a paginação', async ({
    page,
  }) => {
    await page.goto('/c/pneus-para-carros?aro=99')
    await page.waitForLoadState('networkidle')

    await expect(page.getByText('Nenhum pneu com esses filtros')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Limpar os filtros' })).toBeVisible()
    await expect(page.locator('.ts-paginacao')).toHaveCount(0)
  })

  test('CA-03-08: falha da API (?_falha=500) mantém o topo e mostra "Tentar de novo" na vitrine, com status 200', async ({
    page,
    request,
  }) => {
    const resposta = await request.get('/c/pneus-para-carros?_falha=500')
    expect(resposta.status()).toBe(200)

    await page.goto('/c/pneus-para-carros?_falha=500')
    await page.waitForLoadState('networkidle')

    await expect(page.locator('h1')).toHaveText('Pneus para carros')
    await expect(page.getByRole('button', { name: 'Tentar de novo' })).toBeVisible()
  })

  test('slug inexistente responde 404 e mostra a página de não encontrado', async ({
    page,
    request,
  }) => {
    const resposta = await request.get('/c/nao-existe')
    expect(resposta.status()).toBe(404)

    await page.goto('/c/nao-existe')
    await expect(page.getByText('Página não encontrada')).toBeVisible()
  })

  test('números e "Próxima página" na mesma linha; a página atual tem aria-current', async ({
    page,
  }) => {
    await page.goto('/c/pneus-para-carros')
    await page.waitForLoadState('networkidle')

    const atual = page.locator('.ts-paginacao [aria-current="page"]')
    await expect(atual).toHaveText('1')

    const caixaAtual = await atual.boundingBox()
    const proxima = page.getByRole('link', { name: 'Próxima página' })
    const caixaProxima = await proxima.boundingBox()
    expect(caixaAtual).not.toBeNull()
    expect(caixaProxima).not.toBeNull()
    expect(Math.abs(caixaAtual!.y - caixaProxima!.y)).toBeLessThan(5)
  })

  test('não existe faixa de avaliações, "Veja também" nem caixa "Comparar"', async ({ page }) => {
    await page.goto('/c/pneus-para-carros')
    await page.waitForLoadState('networkidle')

    // Só o conteúdo da própria categoria: o rodapé do site já tem "Comparar pneus" de verdade
    // (site inteiro, não desta tela) — não é o que esta regra quer vigiar.
    const texto = await page.locator('.ts-categoria').innerText()
    expect(texto).not.toContain('Veja também')
    expect(texto).not.toContain('Comparar')
    expect(await page.locator('.ts-reputacao').count()).toBe(0)
  })

  test('conferirInvariantes(page) passa', async ({ page }) => {
    test.slow()
    await page.goto('/c/pneus-para-carros')
    await page.waitForLoadState('networkidle')
    // T-0512 empurrou a vitrine pra baixo (o filtro de pneus entrou entre o topo e as facetas):
    // sem rolar, a mesma distância de pré-carregamento do Chromium (T-0218, achado igual com o
    // formulário de newsletter) não alcança mais o card mais embaixo — a imagem nunca chega a
    // carregar de verdade.
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await page.waitForLoadState('networkidle')
    await expect(conferirInvariantes(page)).resolves.toBeUndefined()
  })

  test('T-0318: H1 único, texto de apoio em H2 e JSON-LD válido, já no HTML do servidor', async ({
    request,
  }) => {
    const resposta = await request.get('/c/pneus-para-carros')
    const html = await resposta.text()

    expect(html.match(/<h1[ >]/g)).toHaveLength(1)
    expect(html).toMatch(/<h2[^>]*>\s*Pneus para carros: o que saber antes de comprar\s*<\/h2>/)

    const blocos = [...html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)]
    expect(blocos.length).toBeGreaterThan(0)
    const tipos = blocos.map((bloco) => JSON.parse(bloco[1]!)['@type'])
    expect(tipos).toContain('BreadcrumbList')
    expect(tipos).toContain('FAQPage')

    expect(html).toContain('rel="canonical"')
    expect(html).not.toMatch(/canonical"[^>]*ordem=/)
  })
})
