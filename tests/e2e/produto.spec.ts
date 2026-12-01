import { expect, test, type Page } from '@playwright/test'
import { botaoDoCarrinho, minicart, NOME_DO_3084 } from './_carrinho'
import { abrirProduto, corDoToken, NOME_DO_4360, texto } from './_produto'

// Módulo 04 · a página de produto no computador (1440 px), contra o mock.
// T-0425 (primeira dobra), T-0426 (miolo), T-0427 (Veja também), T-0428 (Comprar), T-0429 (sem
// estoque) e T-0430 (SEO no HTML do servidor).

test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== 'computador', 'só roda no projeto computador (1440px)')
})

function cartao(page: Page) {
  return page.locator('.ts-compra')
}

test.describe('T-0425 · primeira dobra', () => {
  test('CA-04-01: migalhas, H1 no cartão, marca e código, nota, selo e índices; sem banner nem faixa global', async ({
    page,
  }) => {
    await page.goto('/p/3084')

    const migalhas = await page.locator('.ts-migalhas li').allInnerTexts()
    expect(migalhas.map(texto)).toEqual(['Home', 'Pneus para carros', 'Aro 17', NOME_DO_3084])
    await expect(page.locator('h1')).toHaveCount(1)
    await expect(cartao(page).locator('h1')).toHaveText(NOME_DO_3084)
    // textContent: o CSS põe a marca em caixa alta (`text-transform`), o texto é o da API.
    expect(texto(await cartao(page).locator('.ts-produto__marca').textContent())).toBe(
      'Hankook · Cód. 3084',
    )
    await expect(cartao(page).locator('.ts-produto__nota')).toContainText('4,9 (31 avaliações)')
    await expect(cartao(page).locator('.ts-selo--original')).toHaveText(
      'Original do Hyundai i30 e VW Golf',
    )
    await expect(cartao(page).locator('.ts-produto__indices')).toHaveText(
      'Índice 91V: até 615 kg por pneu e 240 km/h',
    )
    await expect(page.locator('.ts-banner')).toHaveCount(0)
    await expect(page.locator('#avaliacoes')).toHaveCount(0)
  })

  test('CA-04-02: R$ 620,00 riscado, 12x e à vista lado a lado com razão de fonte até 1,25, e as 4 formas de pagamento', async ({
    page,
  }) => {
    await abrirProduto(page, '3084')

    expect(texto(await cartao(page).locator('.ts-preco__de').innerText())).toContain('R$ 620,00')
    const [doze, vista] = await cartao(page).locator('.ts-compra__preco').all()
    expect(texto(await doze!.innerText())).toBe('R$ 529,00 em até 12x de R$ 44,08 sem juros')
    expect(texto(await vista!.innerText())).toContain('R$ 502,55 à vista')

    const tamanhos = await cartao(page)
      .locator('.ts-compra__preco strong')
      .evaluateAll((els) => els.map((el) => parseFloat(getComputedStyle(el).fontSize)))
    expect(tamanhos).toHaveLength(2)
    expect(Math.max(...tamanhos) / Math.min(...tamanhos)).toBeLessThanOrEqual(1.25)

    const caixasLadoALado = await cartao(page)
      .locator('.ts-compra__preco')
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top))
    expect(Math.abs(caixasLadoALado[0]! - caixasLadoALado[1]!)).toBeLessThan(2)

    await cartao(page).getByText('Ver todas as formas de pagamento').click()
    const linhas = cartao(page).locator('.ts-compra__tabela tr')
    await expect(linhas).toHaveCount(4)
    expect(texto(await linhas.nth(1).innerText())).toContain('4x de R$ 128,28 (3% de desconto)')
  })

  test('CA-04-03: o 3016 abre no giro; seta direita e arraste trocam o quadro; a seta esquerda no primeiro leva ao último; a miniatura da foto mostra a foto', async ({
    page,
  }) => {
    await abrirProduto(page, '3016')

    const [miniGiro, miniFoto] = await page.locator('.ts-galeria__mini').all()
    await expect(miniGiro!).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('img.ts-galeria__foto')).toBeHidden()
    const giro = page.getByRole('img', { name: /Foto em 360 graus do .*: arraste para girar/ })
    const quadro = giro.locator('img')
    await expect(quadro).toHaveAttribute('src', /\/01\.webp$/)

    await giro.focus()
    await page.keyboard.press('ArrowRight')
    await expect(quadro).toHaveAttribute('src', /\/02\.webp$/)
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowLeft')
    await expect(quadro).toHaveAttribute('src', /\/12\.webp$/)

    const caixa = (await giro.boundingBox())!
    await page.mouse.move(caixa.x + caixa.width / 2, caixa.y + caixa.height / 2)
    await page.mouse.down()
    await page.mouse.move(caixa.x + caixa.width / 2 + 30, caixa.y + caixa.height / 2, {
      steps: 3,
    })
    await page.mouse.up()
    await expect(quadro).toHaveAttribute('src', /\/02\.webp$/)

    await miniFoto!.click()
    await expect(page.locator('img.ts-galeria__foto')).toBeVisible()
    await expect(miniFoto!).toHaveAttribute('aria-pressed', 'true')
  })

  test('CA-04-05: 80010000 vira 80010-000 e, com 4 pneus, "Chega em 2 a 4 dias úteis · Frete grátis", sem guardar o CEP', async ({
    page,
  }) => {
    await abrirProduto(page, '3084')
    const mais = cartao(page).getByRole('button', { name: 'Mais um pneu' })
    for (let i = 0; i < 3; i++) await mais.click()
    await expect(cartao(page).locator('output')).toHaveText('4')

    const campo = cartao(page).getByLabel('CEP', { exact: true })
    await campo.pressSequentially('80010000')
    await expect(campo).toHaveValue('80010-000')
    await cartao(page).getByRole('button', { name: 'Calcular' }).click()

    await expect(cartao(page).locator('.ts-cep [role="status"]')).toHaveText(
      'Chega em 2 a 4 dias úteis · Frete grátis',
    )
    const guardado = await page.evaluate(() =>
      [
        JSON.stringify({ ...localStorage }),
        JSON.stringify({ ...sessionStorage }),
        document.cookie,
      ].join('|'),
    )
    expect(guardado).not.toContain('80010')
  })

  test('CA-04-06: CEP incompleto mostra o erro, volta o foco e não chama a API; oficina conveniada pede tipo "oficina"', async ({
    page,
  }) => {
    await abrirProduto(page, '3084')
    const chamadas: string[] = []
    page.on('request', (pedido) => {
      if (pedido.url().includes('/frete/simulacoes')) chamadas.push(pedido.postData() ?? '')
    })

    const campo = cartao(page).getByLabel('CEP', { exact: true })
    await campo.fill('8001')
    await cartao(page).getByRole('button', { name: 'Calcular' }).click()
    await expect(cartao(page).getByText('Digite o CEP completo, com 8 números.')).toBeVisible()
    await expect(campo).toBeFocused()
    expect(chamadas).toHaveLength(0)

    await cartao(page).getByLabel('Montar em uma oficina conveniada').check()
    await campo.fill('80010000')
    await cartao(page).getByRole('button', { name: 'Calcular' }).click()
    await expect(cartao(page).locator('.ts-cep [role="status"]')).toContainText(
      'na oficina conveniada',
    )
    expect(chamadas).toHaveLength(1)
    expect(JSON.parse(chamadas[0]!)).toMatchObject({ cep: '80010000', tipo: 'oficina' })
  })

  test('/p/9999 responde 404 e mostra a página de não encontrado', async ({ page }) => {
    const resposta = await page.goto('/p/9999')

    expect(resposta?.status()).toBe(404)
    await expect(page.locator('h1')).toHaveText('Página não encontrada')
  })

  test('o lugar do filtro compacto existe e tem até 80 px', async ({ page }) => {
    await page.goto('/p/3084')

    const caixa = await page.locator('.ts-filtro-compacto').boundingBox()
    expect(caixa).not.toBeNull()
    expect(caixa!.height).toBeLessThanOrEqual(80)
  })

  test('"Comparar com outros pneus" aponta para o Comparar com este pneu; o WhatsApp usa o número da navegação', async ({
    page,
  }) => {
    await page.goto('/p/3084')

    await expect(
      cartao(page).getByRole('link', { name: 'Comparar com outros pneus' }),
    ).toHaveAttribute('href', '/comparar?p=3084')
    const numeroDoRodape = await page.locator('a.ts-fab').getAttribute('href')
    await expect(
      cartao(page).getByRole('link', { name: 'Tirar dúvida no WhatsApp' }),
    ).toHaveAttribute('href', numeroDoRodape!)
  })

  test('/p/3084 com o slug oficial abre a mesma página', async ({ page }) => {
    const resposta = await page.goto(
      '/p/3084/pneu-hankook-ventus-prime-2-k115-225-45-r17-91v-pneu-original-hyundai-i30-e-vw-golf',
    )

    expect(resposta?.status()).toBe(200)
    await expect(page.locator('h1')).toHaveText(NOME_DO_3084)
  })
})

test.describe('T-0426 · miolo', () => {
  test('CA-04-07: "golf" em "Buscar modelo" deixa as 2 linhas do Golf; com 8 ou menos, não há busca', async ({
    page,
  }) => {
    await abrirProduto(page, '3084')

    await page.getByRole('searchbox', { name: 'Buscar modelo' }).fill('golf')
    await expect(page.locator('#veiculos tbody tr')).toHaveCount(2)

    // 3194: 2 veículos na base do mock.
    await page.goto('/p/3194')
    await expect(page.locator('#veiculos tbody tr')).toHaveCount(2)
    await expect(page.getByRole('searchbox', { name: 'Buscar modelo' })).toHaveCount(0)
  })

  test('CA-04-11: "Ficha técnica" rola até a seção; toda âncora tem destino; a Descrição tem 900 px e o centro no do container', async ({
    page,
  }) => {
    await abrirProduto(page, '3084')

    const hrefs = await page
      .locator('.ts-ancoras a')
      .evaluateAll((as) => as.map((a) => a.getAttribute('href')))
    expect(hrefs).toEqual([
      '#descricao',
      '#ficha',
      '#inmetro',
      '#veiculos',
      '#avaliacoes-produto',
      '#faq',
    ])
    for (const href of hrefs) await expect(page.locator(href!)).toHaveCount(1)

    await page.locator('.ts-ancoras').getByRole('link', { name: 'Ficha técnica' }).click()
    await expect(page).toHaveURL(/#ficha$/)
    await expect(page.locator('#ficha')).toBeInViewport()

    const [descricao, container] = await Promise.all([
      page.locator('#descricao').boundingBox(),
      page.locator('.ts-produto').boundingBox(),
    ])
    expect(Math.round(descricao!.width)).toBe(900)
    const centroDescricao = descricao!.x + descricao!.width / 2
    const centroContainer = container!.x + container!.width / 2
    expect(Math.abs(centroDescricao - centroContainer)).toBeLessThanOrEqual(2)
  })

  test('a faixa de confiança tem 4 itens, um com a garantia; a garantia não aparece no cartão de compra', async ({
    page,
  }) => {
    await page.goto('/p/3084')

    const itens = page.locator('.ts-confianca li')
    await expect(itens).toHaveCount(4)
    await expect(itens.filter({ hasText: '5 anos contra defeitos de fabricação' })).toHaveCount(1)
    await expect(cartao(page)).not.toContainText('defeitos de fabricação')
  })

  test('a descrição abre recolhida; "Ler mais" expande e troca aria-expanded', async ({ page }) => {
    await abrirProduto(page, '3084')

    const corpo = page.locator('.ts-descricao__corpo')
    const botao = page.locator('#descricao').getByRole('button', { name: 'Ler mais' })
    await expect(corpo).toHaveAttribute('data-recolhido', 'true')
    await expect(botao).toHaveAttribute('aria-expanded', 'false')

    await botao.click()

    await expect(corpo).toHaveAttribute('data-recolhido', 'false')
    await expect(page.locator('#descricao button')).toHaveAttribute('aria-expanded', 'true')
  })

  test('a ficha tem 17 linhas com th scope="row", na ordem da API', async ({ page }) => {
    await page.goto('/p/3084')

    const rotulos = page.locator('#ficha th[scope="row"]')
    await expect(rotulos).toHaveCount(17)
    await expect(rotulos.first()).toHaveText('Medida')
    await expect(rotulos.last()).toHaveText('EAN')
  })

  test('a etiqueta do INMETRO é uma imagem de 600×449 com alt, ao lado da explicação', async ({
    page,
  }) => {
    await page.goto('/p/3084')

    const imagem = page.locator('#inmetro img')
    await expect(imagem).toHaveAttribute('width', '600')
    await expect(imagem).toHaveAttribute('height', '449')
    await expect(imagem).toHaveAttribute('alt', /Etiqueta do INMETRO/)
    await expect(imagem).toHaveAttribute('loading', 'lazy')
    await expect(page.locator('#inmetro .ts-inmetro__texto li')).toHaveCount(3)
  })

  test('as perguntas são um acordeão com 4 itens', async ({ page }) => {
    await page.goto('/p/3084')

    await expect(page.locator('#faq .ts-faq__item')).toHaveCount(4)
    await expect(page.locator('#faq .ts-faq__botao').first()).toHaveAttribute(
      'aria-expanded',
      'true',
    )
  })

  test('#avaliacoes-produto tem o H2 e a nota 4,9; as estrelas do título rolam até ela', async ({
    page,
  }) => {
    await abrirProduto(page, '3084')

    const secao = page.locator('#avaliacoes-produto')
    await expect(secao.locator('h2')).toHaveText('Avaliações de quem comprou')
    await expect(secao.locator('.ts-nota__valor')).toHaveText('4,9')

    await cartao(page).locator('a.ts-produto__nota').click()
    await expect(page).toHaveURL(/#avaliacoes-produto$/)
    await expect(secao).toBeInViewport()
  })
})

test.describe('T-0427 · Veja também', () => {
  test('o 3084 mostra "Veja também" com 4 cards em uma linha, nomes em H2, a introdução e o link do departamento', async ({
    page,
  }) => {
    await abrirProduto(page, '3084')

    const secao = page.locator('#alternativas')
    await expect(secao.locator('h2.ts-secao__titulo')).toHaveText('Veja também')
    const cards = secao.locator('.ts-card')
    await expect(cards).toHaveCount(4)
    await expect(cards.locator('h2')).toHaveCount(4)
    const topos = await cards.evaluateAll((els) =>
      els.map((el) => Math.round(el.getBoundingClientRect().top)),
    )
    expect(new Set(topos).size).toBe(1)
    await expect(secao.locator('.ts-secao__intro')).toHaveText(
      'Outros pneus aro 17 para o mesmo tipo de veículo.',
    )
    await expect(
      secao.getByRole('link', { name: 'Ver todos os pneus para carros' }),
    ).toHaveAttribute('href', '/c/pneus-para-carros')
  })

  test('CA-04-13: com ?_falha=500 nos relacionados, a página responde 200 e a seção não existe', async ({
    page,
  }) => {
    await page.route('**/api/mock/produtos/3084/relacionados**', (rota) =>
      rota.continue({ url: `${rota.request().url().split('?')[0]}?_falha=500` }),
    )

    const resposta = await page.goto('/p/3084')
    await page.waitForLoadState('networkidle')

    expect(resposta?.status()).toBe(200)
    await expect(page.locator('h1')).toHaveText(NOME_DO_3084)
    await expect(page.locator('#alternativas')).toHaveCount(0)
  })

  test('com a lista vazia, a seção não existe', async ({ page }) => {
    await page.route('**/api/mock/produtos/3084/relacionados**', (rota) =>
      rota.fulfill({ status: 200, contentType: 'application/json', body: '{"itens":[]}' }),
    )

    await abrirProduto(page, '3084')

    await expect(page.locator('#alternativas')).toHaveCount(0)
  })

  test('com ?_atraso=800 nos relacionados, o H1 e o preço já estão no HTML do servidor', async ({
    page,
  }) => {
    await page.route('**/api/mock/produtos/3084/relacionados**', (rota) =>
      rota.continue({ url: `${rota.request().url().split('?')[0]}?_atraso=800` }),
    )
    const html = await (await page.request.get('/p/3084')).text()

    expect(html).toContain(`<h1>${NOME_DO_3084}</h1>`)
    expect(texto(html)).toContain('R$ 529,00')

    await page.goto('/p/3084')
    await expect(page.locator('#alternativas .ts-esqueleto').first()).toBeVisible()
    await expect(page.locator('#alternativas .ts-card')).toHaveCount(4)
  })
})

test.describe('T-0428 · Comprar no computador', () => {
  test('CA-04-04: com a quantidade em 4, Comprar adiciona 4 unidades do 3084 e o minicart abre; em 8, o "mais" trava', async ({
    page,
  }) => {
    await abrirProduto(page, '3084')
    const mais = cartao(page).getByRole('button', { name: 'Mais um pneu' })

    for (let i = 0; i < 3; i++) await mais.click()
    await expect(cartao(page).locator('output')).toHaveText('4')
    await cartao(page).getByRole('button', { name: 'Comprar', exact: true }).click()

    await expect(minicart(page)).toBeVisible()
    await expect(minicart(page).locator('output')).toHaveText('4')
    await expect(botaoDoCarrinho(page)).toHaveAttribute('aria-label', 'Carrinho, 4 pneus')

    await minicart(page).getByRole('button', { name: 'Continuar comprando' }).click()
    for (let i = 0; i < 4; i++) await mais.click()
    await expect(cartao(page).locator('output')).toHaveText('8')
    await expect(mais).toBeDisabled()
  })

  test('no computador, a barra fixa não é visível', async ({ page }) => {
    await page.goto('/p/3084')

    await expect(page.locator('.ts-barra-compra')).toBeHidden()
  })

  test('o Comprar do cartão usa o token de ação e tem pelo menos 44 px; os botões da quantidade também', async ({
    page,
  }) => {
    await page.goto('/p/3084')

    const comprar = cartao(page).getByRole('button', { name: 'Comprar', exact: true })
    const fundo = await comprar.evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(fundo).toBe(await corDoToken(page, '--ts-acao'))
    expect((await comprar.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    for (const nome of ['Menos um pneu', 'Mais um pneu']) {
      const caixa = (await cartao(page).getByRole('button', { name: nome }).boundingBox())!
      expect(Math.min(caixa.width, caixa.height)).toBeGreaterThanOrEqual(44)
    }
  })
})

test.describe('T-0429 · sem estoque', () => {
  test('CA-04-08: sem preço, quantidade, Comprar nem CEP; com a previsão, o Avise-me e "Alternativas disponíveis" com 4 cards', async ({
    page,
  }) => {
    await abrirProduto(page, '4360')

    await expect(page.locator('h1')).toHaveText(NOME_DO_4360)
    await expect(page.locator('.ts-compra__precos')).toHaveCount(0)
    await expect(cartao(page).locator('output')).toHaveCount(0)
    await expect(cartao(page).getByRole('button', { name: 'Comprar', exact: true })).toHaveCount(0)
    await expect(page.locator('.ts-cep')).toHaveCount(0)
    await expect(cartao(page)).toContainText('Sem estoque no momento')
    expect(texto(await cartao(page).innerText())).toContain('Previsão de chegada: 12 de dezembro')
    await expect(cartao(page).locator('form.ts-avise')).toHaveCount(1)
    const secao = page.locator('#alternativas')
    await expect(secao.locator('h2.ts-secao__titulo')).toHaveText('Alternativas disponíveis')
    await expect(secao.locator('.ts-card')).toHaveCount(4)
    await expect(cartao(page).locator('a[href="#alternativas"]')).toHaveCount(1)
  })

  test('CA-04-09: o Avise-me confirma com a mensagem da API; "cliente@" mostra o erro do campo e não chama a API', async ({
    page,
  }) => {
    await abrirProduto(page, '4360')
    const chamadas: string[] = []
    page.on('request', (pedido) => {
      if (pedido.url().includes('/avise-me')) chamadas.push(pedido.url())
    })
    const campo = cartao(page).getByLabel('Seu e-mail')
    const avisar = cartao(page).getByRole('button', { name: 'Avise-me' })

    await campo.fill('cliente@')
    await avisar.click()
    await expect(
      cartao(page).getByText('Digite um e-mail válido, como nome@exemplo.com.br.'),
    ).toBeVisible()
    expect(chamadas).toHaveLength(0)

    await campo.fill('cliente@exemplo.com.br')
    await avisar.click()
    await expect(cartao(page).locator('.ts-avise [role="status"]')).toHaveText(
      'Pronto: avisamos cliente@exemplo.com.br assim que o pneu voltar ao estoque.',
    )
    expect(chamadas).toHaveLength(1)
    expect(chamadas[0]).toContain('/produtos/4360/avise-me')
  })

  test('o link "Comparar com outros pneus" não aparece', async ({ page }) => {
    await page.goto('/p/4360')

    await expect(page.getByRole('link', { name: 'Comparar com outros pneus' })).toHaveCount(0)
  })
})

test.describe('T-0430 · SEO no HTML do servidor', () => {
  test('CA-04-12: um único H1, o title, o JSON-LD Product com gtin13, preço e InStock, e o BreadcrumbList com 3 itens', async ({
    page,
  }) => {
    const html = await (await page.request.get('/p/3084')).text()

    expect(html.match(/<h1[\s>]/g)).toHaveLength(1)
    // O SSR escapa a barra da medida no <title> (`&#x2F;`).
    const titulo = html.match(/<title>(.*?)<\/title>/)?.[1]?.replaceAll('&#x2F;', '/')
    expect(titulo).toBe(`${NOME_DO_3084} | TireShop`)
    expect(html).toMatch(/<link[^>]+rel="canonical"[^>]+\/p\/3084\/pneu-hankook/)

    const blocos = [
      ...html.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs),
    ].map((m) => JSON.parse(m[1]!) as Record<string, unknown>)
    const product = blocos.find((b) => b['@type'] === 'Product') as {
      gtin13: string
      offers: { price: string; availability: string }
    }
    expect(product.gtin13).toBe('8808563325293')
    expect(product.offers.price).toBe('502.55')
    expect(product.offers.availability).toBe('https://schema.org/InStock')
    const breadcrumb = blocos.find((b) => b['@type'] === 'BreadcrumbList') as {
      itemListElement: unknown[]
    }
    expect(breadcrumb.itemListElement).toHaveLength(3)
  })

  test('sem estoque, o Product diz OutOfStock e não tem preço', async ({ page }) => {
    const html = await (await page.request.get('/p/4360')).text()

    const product = [
      ...html.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs),
    ]
      .map((m) => JSON.parse(m[1]!) as { '@type': string; offers?: Record<string, unknown> })
      .find((b) => b['@type'] === 'Product')
    expect(product?.offers?.availability).toBe('https://schema.org/OutOfStock')
    expect(product?.offers && 'price' in product.offers).toBe(false)
  })
})
