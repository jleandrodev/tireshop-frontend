import { expect, test, type Page } from '@playwright/test'

// T-1012 · REQ-10-01, REQ-10-03, REQ-10-07, REQ-10-09, REQ-10-10, REQ-10-11, REQ-10-12: a página
// de política no computador (1440 px), contra o mock. O celular e as 8 páginas são da T-1013.
// A lista do menu e a política são buscadas no servidor: a falha de cada uma é simulada pelos
// parâmetros de desenvolvimento do plugin 12.conteudo.ts (`_falha_politicas`, `_falha_politica`),
// porque o `page.route` do Playwright não alcança o servidor.

test.skip(
  ({ viewport }) => (viewport?.width ?? 0) < 1000,
  'só no computador (T-1013 cobre o celular)',
)

function menuFixo(page: Page) {
  return page.locator('.ts-politicas-nav__fixo')
}

async function abrir(page: Page, caminho: string) {
  const resposta = await page.goto(caminho)
  await page.waitForLoadState('networkidle')
  return resposta
}

test('CA-10-01: Trocas e Devoluções abre com o H1 literal, as migalhas, o menu de 280 px com um item ativo, 2 avisos e 4 passos', async ({
  page,
}) => {
  const resposta = await abrir(page, '/ajuda/trocas-e-devolucoes')

  expect(resposta?.status()).toBe(200)
  await expect(page.locator('h1')).toHaveText(
    'Política de trocas e devoluções TireShop: Saiba como funciona',
  )
  await expect(page.locator('.ts-politica__eyebrow')).toHaveText('Políticas e ajuda')
  expect(await page.locator('.ts-migalhas li').allInnerTexts()).toEqual([
    'Home',
    'Ajuda',
    'Trocas e Devoluções',
  ])
  await expect(page.locator('.ts-migalhas a')).toHaveCount(1)
  const ativos = menuFixo(page).locator('a[aria-current="page"]')
  await expect(ativos).toHaveCount(1)
  await expect(ativos).toHaveText('Trocas e Devoluções')
  await expect(page.locator('.ts-politica__aviso')).toHaveCount(2)
  const passos = page.locator('ol.ts-passos > li')
  await expect(passos).toHaveCount(4)
  await expect(passos.first()).toContainText(
    'pelo menos três imagens dos produtos com suas etiquetas',
  )
})

test('o menu fixo tem position: sticky e 280 px de largura', async ({ page }) => {
  await abrir(page, '/ajuda/trocas-e-devolucoes')

  const fixo = menuFixo(page)
  expect(await fixo.evaluate((el) => getComputedStyle(el).position)).toBe('sticky')
  const caixa = (await page.locator('aside.ts-politicas-nav').boundingBox())!
  expect(Math.abs(caixa.width - 280)).toBeLessThanOrEqual(1)
})

test('CA-10-02: clicar em "Como Comprar" no menu leva a /ajuda/como-comprar, com o H1 dela e só ela marcada', async ({
  page,
}) => {
  await abrir(page, '/ajuda/trocas-e-devolucoes')

  await menuFixo(page).getByRole('link', { name: 'Como Comprar' }).click()

  await expect(page).toHaveURL(/\/ajuda\/como-comprar$/)
  await expect(page.locator('h1')).toHaveText(
    'Como Comprar Pneus Online na TireShop de Forma Fácil',
  )
  const ativos = menuFixo(page).locator('a[aria-current="page"]')
  await expect(ativos).toHaveCount(1)
  await expect(ativos).toHaveText('Como Comprar')
})

test('CA-10-03: em /ajuda/privacidade, rolando 1.500 px, o menu continua visível logo abaixo do cabeçalho', async ({
  page,
}) => {
  await abrir(page, '/ajuda/privacidade')

  await page.mouse.wheel(0, 1500)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThanOrEqual(1400)
  await page.waitForTimeout(300)

  const fixo = menuFixo(page)
  await expect(fixo).toBeInViewport()
  const topo = (await fixo.boundingBox())!.y
  const alturaDoCabecalho = await page.evaluate(() =>
    parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ts-header-h')),
  )
  expect(topo).toBeGreaterThanOrEqual(0)
  expect(topo).toBeLessThanOrEqual(alturaDoCabecalho + 40)
})

test('a linha abaixo do H1 mostra "Atualizado em 4 de novembro de 2026"', async ({ page }) => {
  await abrir(page, '/ajuda/trocas-e-devolucoes')

  await expect(page.locator('.ts-politica__data')).toHaveText('Atualizado em 4 de novembro de 2026')
})

test('CA-10-06: o H1 de Garantia é exatamente "Politica de Garantia"', async ({ page }) => {
  await abrir(page, '/ajuda/garantia')

  expect(await page.locator('h1').textContent()).toBe('Politica de Garantia')
})

test('CA-10-07: Trocas mostra o contato próprio; Privacidade, o padrão; as duas com WhatsApp e e-mail', async ({
  page,
}) => {
  await abrir(page, '/ajuda/trocas-e-devolucoes')
  const contato = page.locator('section.ts-contato')
  await expect(contato.locator('p')).toContainText(
    'telefone 41-3317-2251 ou Whatsapp 41-3317-2251.',
  )
  await expect(contato.getByRole('link', { name: 'WhatsApp (41) 3317-2251' })).toBeVisible()
  await expect(contato.getByRole('link', { name: 'contato@tireshop.com.br' })).toHaveAttribute(
    'href',
    'mailto:contato@tireshop.com.br',
  )

  await abrir(page, '/ajuda/privacidade')
  await expect(contato.locator('p')).toContainText('contato@tireshop.com.br')
  await expect(contato.locator('p')).toContainText('(41) 3317-2251')
  await expect(contato.getByRole('link', { name: 'WhatsApp (41) 3317-2251' })).toHaveAttribute(
    'href',
    'https://wa.me/554133172251',
  )
  await expect(contato.getByRole('link', { name: 'contato@tireshop.com.br' })).toBeVisible()
})

test('CA-10-08: /ajuda/politica-inexistente responde 404 com a página de não encontrado', async ({
  page,
}) => {
  const resposta = await page.goto('/ajuda/politica-inexistente')

  expect(resposta?.status()).toBe(404)
  await expect(page.locator('h1')).toHaveText('Página não encontrada')
})

test('CA-10-09: com falha em /politicas, o texto aparece inteiro, o menu mostra o erro e o status é 200', async ({
  page,
}) => {
  const resposta = await abrir(page, '/ajuda/garantia?_falha_politicas=500')

  expect(resposta?.status()).toBe(200)
  await expect(page.locator('h1')).toHaveText('Politica de Garantia')
  await expect(page.locator('.ts-politica__aviso')).toHaveCount(1)
  const menu = page.locator('aside.ts-politicas-nav')
  await expect(menu.locator('.ts-estado-erro')).toBeVisible()
  await expect(menu.locator('.ts-politicas-nav__lista')).toHaveCount(0)

  await menu.getByRole('button', { name: 'Tentar de novo' }).click()
  await expect(menuFixo(page).locator('.ts-politicas-nav__lista a')).toHaveCount(8)
})

test('com falha na política, o lugar do texto mostra "Tentar de novo" e o menu continua', async ({
  page,
}) => {
  const resposta = await abrir(page, '/ajuda/garantia?_falha_politica=500')

  expect(resposta?.status()).toBe(200)
  const corpo = page.locator('.ts-politica__corpo')
  await expect(corpo.getByRole('button', { name: 'Tentar de novo' })).toBeVisible()
  await expect(menuFixo(page).locator('.ts-politicas-nav__lista a')).toHaveCount(8)

  await corpo.getByRole('button', { name: 'Tentar de novo' }).click()
  await expect(page.locator('h1')).toHaveText('Politica de Garantia')
})

test('o filtro compacto vem acima das migalhas, e a faixa de avaliações antes do rodapé', async ({
  page,
}) => {
  await abrir(page, '/ajuda/trocas-e-devolucoes')

  const filtro = (await page.locator('form.ts-filtro-compacto').boundingBox())!
  const migalhas = (await page.locator('.ts-migalhas').boundingBox())!
  expect(filtro.y).toBeLessThan(migalhas.y)

  const faixa = page.locator('#avaliacoes')
  await expect(faixa).toBeVisible()
  const ordem = await page.evaluate(() => {
    const faixaEl = document.querySelector('#avaliacoes')!
    const rodape = document.querySelector('footer')!
    const contato = document.querySelector('section.ts-contato')!
    return {
      faixaAntesDoRodape: Boolean(
        faixaEl.compareDocumentPosition(rodape) & Node.DOCUMENT_POSITION_FOLLOWING,
      ),
      contatoAntesDaFaixa: Boolean(
        contato.compareDocumentPosition(faixaEl) & Node.DOCUMENT_POSITION_FOLLOWING,
      ),
    }
  })
  expect(ordem).toEqual({ faixaAntesDoRodape: true, contatoAntesDaFaixa: true })
})

test('o HTML do servidor tem um H1, a canônica e o BreadcrumbList', async ({ request }) => {
  const resposta = await request.get('/ajuda/trocas-e-devolucoes')
  const html = await resposta.text()

  expect(html.match(/<h1[\s>]/g)).toHaveLength(1)
  expect(html).toMatch(
    /<link[^>]+rel="canonical"[^>]+href="http:\/\/localhost:3000\/ajuda\/trocas-e-devolucoes"/,
  )
  expect(html).toContain('"@type":"BreadcrumbList"')
  expect(html).not.toContain('"@type":"FAQPage"')
  expect(html).toContain('<title>Trocas e Devoluções | Ajuda | TireShop</title>')
})
