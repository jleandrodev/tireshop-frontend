import { expect, test } from '@playwright/test'
import { botaoDoCarrinho, esperarCarrinhoCarregado, minicart, NOME_DO_3084 } from './_carrinho'
import {
  abrirHome,
  acrescentarNaConsulta,
  ofertas,
  ordemDasSecoes,
  secaoDeLojas,
  texto,
} from './_home'
import { rolarAteOFim } from './_produto'

// Módulo 09 · a Home no computador (1440 px), contra o mock. T-0913 (composição) e T-0914 (SEO no
// HTML do servidor). O celular e os invariantes estão em home-invariantes.spec.ts (T-0915).

test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== 'computador', 'só roda no projeto computador (1440px)')
})

test.describe('T-0913 · composição da Home', () => {
  test('CA-09-01: o banner "Ofertas em pneus aro 17 a 22" (1440×320), os controles e o filtro sobreposto à base do banner', async ({
    page,
  }) => {
    await abrirHome(page)

    const banner = page.locator('section.ts-banner')
    await expect(banner).toHaveAttribute('aria-label', 'Campanhas')
    const primeira = banner.locator('.ts-banner__slide img').first()
    await expect(primeira).toHaveAttribute('alt', /^Ofertas em pneus aro 17 a 22/)
    await expect(primeira).toHaveAttribute('width', '1440')
    await expect(primeira).toHaveAttribute('height', '320')
    expect(await primeira.evaluate((img) => (img as HTMLImageElement).currentSrc)).toContain(
      'ofertas-aro-c',
    )
    await expect(banner.getByRole('button', { name: 'Campanha anterior' })).toBeVisible()
    await expect(banner.locator('.ts-banner__ponto')).toHaveCount(3)
    await expect(banner.getByRole('button', { name: 'Próxima campanha' })).toBeVisible()

    const caixaDoBanner = (await banner.boundingBox())!
    const caixaDoFiltro = (await page.locator('.ts-hero__filtro .ts-filtro').boundingBox())!
    expect(caixaDoFiltro.y).toBeLessThan(caixaDoBanner.y + caixaDoBanner.height)
    expect(caixaDoFiltro.y).toBeGreaterThan(caixaDoBanner.y)
  })

  test('CA-09-02: o banner não anda sozinho em 8 segundos; "Próxima campanha" mostra o segundo e marca o segundo ponto', async ({
    page,
  }) => {
    test.slow()
    await abrirHome(page)
    const trilho = page.locator('.ts-banner__trilho')
    const pontos = page.locator('.ts-banner__ponto')

    await page.waitForTimeout(8_000)
    expect(await trilho.evaluate((el) => el.scrollLeft)).toBe(0)
    await expect(pontos.nth(0)).toHaveAttribute('aria-current', 'true')

    await page.getByRole('button', { name: 'Próxima campanha' }).click()

    await expect(pontos.nth(1)).toHaveAttribute('aria-current', 'true')
    await expect
      .poll(() => trilho.evaluate((el) => Math.round(el.scrollLeft / el.clientWidth)))
      .toBe(1)
    const segundo = page.locator('.ts-banner__slide').nth(1)
    await expect(segundo.locator('img')).toHaveAttribute(
      'alt',
      /^Frete grátis acima de R\$ 1\.000 no Sul e Sudeste/,
    )
    await expect
      .poll(async () => Math.abs((await segundo.boundingBox())!.x), { timeout: 5_000 })
      .toBeLessThan(2)
  })

  test('CA-09-04: 8 cards em 2 linhas de 4; o primeiro é o 3084 com "R$ 529,00", "12x de R$ 44,08" e "R$ 502,55 à vista"', async ({
    page,
  }) => {
    await abrirHome(page)

    const cards = ofertas(page).locator('.ts-card')
    await expect(cards).toHaveCount(8)
    const tops = await cards.evaluateAll((els) =>
      els.map((el) => Math.round(el.getBoundingClientRect().top)),
    )
    expect(new Set(tops).size).toBe(2)
    expect(tops.slice(0, 4).every((top) => top === tops[0])).toBe(true)

    const primeiro = cards.first()
    expect(texto(await primeiro.locator('.ts-card__nome').textContent())).toMatch(
      /^Pneu Hankook Ventus Prime 2 K115 225\/45 R17 91V/,
    )
    const precos = texto(await primeiro.locator('.ts-preco').textContent())
    expect(precos).toContain('R$ 529,00')
    expect(precos).toContain('12x de R$ 44,08')
    expect(precos).toContain('R$ 502,55 à vista')
  })

  test('CA-09-05: 5 cards de loja, de Novo Hamburgo a Ribeirão Preto, com "Ver a loja" amarelo levando à loja', async ({
    page,
  }) => {
    await abrirHome(page)

    const cartoes = secaoDeLojas(page).locator('.ts-loja')
    await expect(cartoes).toHaveCount(5)
    expect(texto(await cartoes.first().locator('h3').textContent())).toBe('Novo Hamburgo RS')
    expect(texto(await cartoes.last().locator('h3').textContent())).toBe('Ribeirão Preto SP')

    const botao = cartoes.first().getByRole('link', { name: 'Ver a loja' })
    await expect(botao).toHaveAttribute('href', '/lojas/novo-hamburgo')
    const [fundo, marca] = await botao.evaluate((el) => {
      const prova = document.createElement('span')
      prova.style.backgroundColor = 'var(--ts-brand)'
      document.body.appendChild(prova)
      const cor = getComputedStyle(prova).backgroundColor
      prova.remove()
      return [getComputedStyle(el).backgroundColor, cor]
    })
    expect(fundo).toBe(marca)
  })

  test('CA-09-06: um único H1, o título do texto de apoio, com a imagem ao lado e "Ler mais"', async ({
    page,
  }) => {
    await abrirHome(page)

    await expect(page.locator('h1')).toHaveCount(1)
    const seo = page.locator('.ts-seo')
    await expect(seo.locator('h1')).toHaveText(
      'Loja de pneus TireShop: referência em confiança e variedade desde 2001',
    )
    await expect(seo.locator('img.ts-seo__img')).toHaveCount(1)
    const lerMais = seo.getByRole('button', { name: 'Ler mais' })
    await expect(lerMais).toHaveAttribute('aria-expanded', 'false')
    await lerMais.click()
    await expect(seo.getByRole('button', { name: 'Ler menos' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
  })

  test('CA-09-07: "Guia do Pneu" com 3 artigos; o primeiro leva ao blog atual', async ({
    page,
  }) => {
    await abrirHome(page)

    const blog = page.locator('section', { has: page.locator('h2', { hasText: 'Guia do Pneu' }) })
    const artigos = blog.locator('article.ts-artigo')
    await expect(artigos).toHaveCount(3)
    const link = artigos.first().locator('h3 a')
    await expect(link).toHaveText('Pneu ressecado: causas, riscos e como identificar')
    await expect(link).toHaveAttribute('href', 'https://www.tireshop.com.br/Blog/pneu-ressecado')
  })

  test('CA-09-08: a ordem das seções é a do protótipo, e a faixa de avaliações aparece uma vez', async ({
    page,
  }) => {
    await abrirHome(page)
    await expect(page.locator('#avaliacoes .ts-nota')).toBeVisible()

    expect(await ordemDasSecoes(page)).toEqual([
      'ts-hero ts-hero--c',
      'ofertas',
      'Condições de compra',
      'lojas',
      'departamentos',
      'entrega',
      'marcas',
      'avaliacoes',
      'Compre com segurança',
      'Guia do Pneu',
      'Sobre a TireShop',
      'faq',
    ])
    await expect(page.getByRole('heading', { name: 'O que dizem os clientes' })).toHaveCount(1)
    await expect(page.locator('#avaliacoes')).toHaveCount(1)
  })

  test('as perguntas são um acordeão com 6 itens, ao lado do botão do WhatsApp com "(41) 3317-2251"', async ({
    page,
  }) => {
    await abrirHome(page)

    const faq = page.locator('section#faq')
    const botoes = faq.locator('.ts-faq__botao')
    await expect(botoes).toHaveCount(6)
    await expect(botoes.first()).toHaveAttribute('aria-expanded', 'true')
    await botoes.nth(1).click()
    await expect(botoes.nth(1)).toHaveAttribute('aria-expanded', 'true')
    const whatsapp = faq.locator('.ts-faq-grade__lado a.ts-btn--whatsapp')
    expect(texto(await whatsapp.textContent())).toBe('(41) 3317-2251')
    await expect(whatsapp).toHaveAttribute('href', 'https://wa.me/554133172251')
  })

  test('CA-09-09: com ?_falha=500 em /produtos, a página responde 200, as ofertas mostram "Tentar de novo" e os outros blocos aparecem', async ({
    page,
  }) => {
    await acrescentarNaConsulta(page, (url) => url.pathname === '/api/mock/produtos', {
      _falha: '500',
    })

    const resposta = await page.goto('/')
    await page.waitForLoadState('networkidle')

    expect(resposta?.status()).toBe(200)
    await expect(ofertas(page).getByRole('button', { name: 'Tentar de novo' })).toBeVisible()
    await expect(ofertas(page).locator('.ts-card')).toHaveCount(0)
    await expect(secaoDeLojas(page).locator('.ts-loja')).toHaveCount(5)
    await expect(page.locator('#avaliacoes .ts-nota')).toBeVisible()
    await expect(page.locator('h1')).toHaveCount(1)

    await page.unrouteAll({ behavior: 'ignoreErrors' })
    await ofertas(page).getByRole('button', { name: 'Tentar de novo' }).click()
    await expect(ofertas(page).locator('.ts-card')).toHaveCount(8)
  })

  test('CA-09-09: com falha em /lojas, só a seção de lojas some', async ({ page }) => {
    await acrescentarNaConsulta(page, (url) => url.pathname === '/api/mock/lojas', {
      _falha: '500',
    })

    const resposta = await page.goto('/')
    await page.waitForLoadState('networkidle')

    expect(resposta?.status()).toBe(200)
    await expect(secaoDeLojas(page)).toHaveCount(0)
    await expect(ofertas(page).locator('.ts-card')).toHaveCount(8)
    await expect(page.locator('#avaliacoes .ts-nota')).toBeVisible()
  })

  test('CA-09-09: com falha em /avaliacoes/resumo, só a faixa de avaliações some', async ({
    page,
  }) => {
    await acrescentarNaConsulta(page, (url) => url.pathname === '/api/mock/avaliacoes/resumo', {
      _falha: '500',
    })

    const resposta = await page.goto('/')
    await page.waitForLoadState('networkidle')

    expect(resposta?.status()).toBe(200)
    await expect(page.locator('#avaliacoes')).toHaveCount(0)
    await expect(ofertas(page).locator('.ts-card')).toHaveCount(8)
    await expect(secaoDeLojas(page).locator('.ts-loja')).toHaveCount(5)
  })

  test('Comprar no primeiro card adiciona o 3084 e abre o minicart', async ({ page }) => {
    await abrirHome(page)
    await esperarCarrinhoCarregado(page)

    await ofertas(page)
      .getByRole('button', { name: `Comprar ${NOME_DO_3084}`, exact: true })
      .click()

    const painel = minicart(page)
    await expect(painel).toBeVisible()
    await expect(painel.locator('.ts-minicart__aviso')).toHaveText(`Adicionado: ${NOME_DO_3084}`)
    await expect(botaoDoCarrinho(page)).toHaveAttribute('aria-label', 'Carrinho, 1 pneu')
  })

  test('toda imagem abaixo da primeira dobra tem loading="lazy"; nenhum iframe na página', async ({
    page,
  }) => {
    await abrirHome(page)
    await rolarAteOFim(page)

    const dobra = page.viewportSize()!.height
    const semLazy = await page.locator('#conteudo img').evaluateAll(
      (imagens, limite) =>
        imagens
          .filter((img) => img.getBoundingClientRect().top + window.scrollY >= limite)
          .filter((img) => img.getAttribute('loading') !== 'lazy')
          .map((img) => img.getAttribute('src')),
      dobra,
    )
    expect(semLazy).toEqual([])
    await expect(page.locator('iframe')).toHaveCount(0)
  })
})

test.describe('T-0914 · SEO no HTML do servidor', () => {
  test('CA-09-10: sem JavaScript, o <title> é o de seo, a canônica é "/" e há um FAQPage com 6 perguntas', async ({
    request,
  }) => {
    const resposta = await request.get('/')
    const html = await resposta.text()

    expect(resposta.status()).toBe(200)
    expect(html).toContain(
      '<title>TireShop: pneus novos com nota fiscal e garantia, em até 12x sem juros</title>',
    )
    const canonica = html.match(/<link[^>]*rel="canonical"[^>]*>/)?.[0] ?? ''
    expect(canonica).toContain('href="http://localhost:3000/"')
    const blocos = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)]
      .map((achado) => JSON.parse(achado[1]!) as { '@type': string; mainEntity?: unknown[] })
      .filter((bloco) => bloco['@type'] === 'FAQPage')
    expect(blocos).toHaveLength(1)
    expect(blocos[0]?.mainEntity).toHaveLength(6)
  })

  test('CA-09-06: sem JavaScript, há um único H1, dentro do texto de apoio; as outras seções usam H2', async ({
    request,
  }) => {
    const html = await (await request.get('/')).text()

    const h1s = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)]
    expect(h1s).toHaveLength(1)
    expect(texto(h1s[0]![1]!)).toBe(
      'Loja de pneus TireShop: referência em confiança e variedade desde 2001',
    )
    expect(html).toMatch(/class="ts-seo__titulo"[^>]*>\s*Loja de pneus TireShop/)
    for (const titulo of ['Entrega em todo o Brasil', 'Compre com segurança', 'Guia do Pneu']) {
      expect(html).toMatch(new RegExp(`<h2[^>]*>\\s*${titulo}\\s*</h2>`))
    }
  })
})
