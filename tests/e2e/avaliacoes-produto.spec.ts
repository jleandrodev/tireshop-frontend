import { expect, test } from '@playwright/test'
import { NOME_DO_3084 } from './_carrinho'
import {
  abrirSecao,
  acrescentarNaConsulta,
  botaoVerMais,
  listaDeAvaliacoes,
  secaoDeAvaliacoes,
} from './_avaliacoes'
import { abrirProduto, texto } from './_produto'

// T-0711 · REQ-07-03..REQ-07-10: a seção de avaliações na página de produto, no computador
// (1440 px), contra o mock.

test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== 'computador', 'só roda no projeto computador (1440px)')
})

test('CA-07-01: "4,9 de 5", a legenda da Trustvox e o carrossel com 6 depoimentos, o primeiro de "Fernanda S."', async ({
  page,
}) => {
  await abrirProduto(page, '3084')
  await abrirSecao(page)

  const secao = secaoDeAvaliacoes(page)
  await expect(secao.locator('h2')).toHaveText('Avaliações de quem comprou')
  expect(texto(await secao.locator('.ts-nota').innerText())).toBe(
    '4,9 de 5 31 avaliações de compras verificadas, pela Trustvox.',
  )
  const depoimentos = secao.locator('figure.ts-depoimento')
  await expect(depoimentos).toHaveCount(6)
  await expect(depoimentos.first().locator('figcaption')).toHaveText('Fernanda S., Caxias do Sul')
  await expect(secao.getByRole('list', { name: 'Depoimentos' })).toBeVisible()
})

test('CA-07-02: a lista começa na 7ª — 5 avaliações, a primeira de "Rafael J." (Sorocaba, SP · 03/08/2026), avatar "RJ", e "restam 20"', async ({
  page,
}) => {
  await abrirProduto(page, '3084')
  await abrirSecao(page)

  const secao = secaoDeAvaliacoes(page)
  await expect(secao.locator('h3')).toHaveText('Todas as avaliações')
  await expect(listaDeAvaliacoes(page)).toHaveCount(5)
  const primeira = listaDeAvaliacoes(page).first()
  await expect(primeira.locator('.ts-avaliacao__quem strong')).toHaveText('Rafael J.')
  expect(texto(await primeira.locator('.ts-avaliacao__quem span').innerText())).toBe(
    'Sorocaba, SP · 03/08/2026',
  )
  await expect(primeira.locator('time')).toHaveAttribute('datetime', '2026-08-03')
  await expect(primeira.locator('.ts-avaliacao__avatar')).toHaveText('RJ')
  await expect(primeira.locator('.ts-avaliacao__avatar')).toHaveAttribute('aria-hidden', 'true')
  expect(texto(await botaoVerMais(page).innerText())).toBe('Ver mais avaliações (restam 20)')
})

test('CA-07-03: "Ver mais" de 5 em 5 — 10 e "restam 15", foco na 6ª; mais três vezes, 25 e sem botão', async ({
  page,
}) => {
  await abrirProduto(page, '3084')
  await abrirSecao(page)

  await botaoVerMais(page).click()

  await expect(listaDeAvaliacoes(page)).toHaveCount(10)
  expect(texto(await botaoVerMais(page).innerText())).toBe('Ver mais avaliações (restam 15)')
  await expect(listaDeAvaliacoes(page).nth(5)).toBeFocused()

  for (const esperado of [15, 20, 25]) {
    await botaoVerMais(page).click()
    await expect(listaDeAvaliacoes(page)).toHaveCount(esperado)
  }
  await expect(botaoVerMais(page)).toHaveCount(0)
  await expect(listaDeAvaliacoes(page).last().locator('.ts-avaliacao__quem strong')).not.toHaveText(
    '',
  )
})

test('CA-07-04: as estrelas do título levam a #avaliacoes-produto, que recebe o foco', async ({
  page,
}) => {
  await abrirProduto(page, '3084')

  await page.locator('.ts-compra a.ts-produto__nota').click()

  await expect(page).toHaveURL(/#avaliacoes-produto$/)
  await expect(secaoDeAvaliacoes(page)).toBeInViewport()
  await expect(secaoDeAvaliacoes(page)).toBeFocused()
})

test('CA-07-05: com ?_falha=500 no resumo, a página responde 200, com H1, preço e Comprar, e a seção mostra "Tentar de novo"', async ({
  page,
}) => {
  await acrescentarNaConsulta(page, (url) => url.pathname.endsWith('/avaliacoes/resumo'), {
    _falha: '500',
  })

  const resposta = await page.goto('/p/3084')
  await page.waitForLoadState('networkidle')

  expect(resposta?.status()).toBe(200)
  await expect(page.locator('h1')).toHaveText(NOME_DO_3084)
  await expect(page.locator('.ts-compra__preco').first()).toContainText('R$')
  await expect(page.locator('.ts-compra').getByRole('button', { name: 'Comprar' })).toBeVisible()
  const secao = secaoDeAvaliacoes(page)
  await expect(secao.locator('.ts-estado-erro')).toBeVisible()
  await expect(secao.getByRole('button', { name: 'Tentar de novo' })).toBeVisible()
  await expect(secao.locator('figure.ts-depoimento')).toHaveCount(0)
})

test('CA-07-05: com a falha só na lista, o "Ver mais" mantém as 5 avaliações, com a mensagem ao lado do botão', async ({
  page,
}) => {
  await acrescentarNaConsulta(
    page,
    (url) => url.pathname.endsWith('/avaliacoes') && url.searchParams.get('deslocamento') !== '6',
    { _falha: '500' },
  )
  await abrirProduto(page, '3084')
  await abrirSecao(page)

  await botaoVerMais(page).click()

  const acoes = secaoDeAvaliacoes(page).locator('.ts-avaliacoes__acoes')
  await expect(acoes.getByRole('alert')).toHaveText(
    'Não foi possível carregar mais avaliações. Tente de novo.',
  )
  await expect(listaDeAvaliacoes(page)).toHaveCount(5)
  await expect(botaoVerMais(page)).toBeEnabled()
})

test('CA-07-07: produto com total 0 não tem estrelas no título, nem a âncora "Avaliações", nem a seção', async ({
  page,
}) => {
  // Nenhum produto do mock tem `total: 0`, e o produto é buscado no servidor na abertura. Numa
  // navegação do cliente (o roteador do Vue, sem recarregar), ele é buscado no navegador: então a
  // resposta de /produtos/3084 é trocada aqui e o 3084 é aberto pelo roteador, a partir do 3016.
  let trocado = false
  await page.route(
    (url) => url.pathname === '/api/mock/produtos/3084',
    async (route) => {
      trocado = true
      const resposta = await route.fetch()
      const produto = (await resposta.json()) as Record<string, unknown>
      await route.fulfill({
        response: resposta,
        json: { ...produto, avaliacao: { nota: 4.9, total: 0 } },
      })
    },
  )
  await abrirProduto(page, '3016')

  await page.evaluate(() => {
    const raiz = document.querySelector('#__nuxt') as unknown as {
      __vue_app__: { config: { globalProperties: { $router: { push: (to: string) => unknown } } } }
    }
    return raiz.__vue_app__.config.globalProperties.$router.push('/p/3084')
  })

  await expect(page.locator('h1')).toHaveText(NOME_DO_3084)
  await expect(page.locator('.ts-compra .ts-produto__nota')).toHaveCount(0)
  await expect(page.locator('.ts-ancoras a[href="#avaliacoes-produto"]')).toHaveCount(0)
  await expect(page.locator('#avaliacoes-produto')).toHaveCount(0)
  expect(trocado).toBe(true)
})

test('com ?_atraso=1500 nas avaliações, o H1 e o preço já estão no HTML do servidor, e a seção espera no navegador', async ({
  page,
}) => {
  const html = await (await page.request.get('/p/3084')).text()
  expect(html).toContain(NOME_DO_3084)
  expect(html).toMatch(/R\$(\s|&nbsp;)?529,00/)
  expect(html).toContain('id="avaliacoes-produto"')
  expect(html).not.toContain('Fernanda S.')

  await acrescentarNaConsulta(page, () => true, { _atraso: '1500' })
  await page.goto('/p/3084')

  await expect(page.locator('h1')).toHaveText(NOME_DO_3084)
  await expect(secaoDeAvaliacoes(page).locator('.ts-esqueleto').first()).toBeAttached()
  await expect(secaoDeAvaliacoes(page).locator('figure.ts-depoimento')).toHaveCount(6, {
    timeout: 10_000,
  })
})

test('nenhum pedido de rede sai para domínio de terceiro, e não há iframe na página', async ({
  page,
}) => {
  const terceiros: string[] = []
  page.on('request', (pedido) => {
    const { hostname } = new URL(pedido.url())
    if (hostname !== 'localhost' && hostname !== '127.0.0.1') terceiros.push(pedido.url())
  })

  await abrirProduto(page, '3084')
  await abrirSecao(page)
  await botaoVerMais(page).click()
  await expect(listaDeAvaliacoes(page)).toHaveCount(10)

  expect(terceiros).toEqual([])
  await expect(page.locator('iframe')).toHaveCount(0)
  // Nenhum widget da Trustvox: o que há dela é o link do selo no rodapé (T-1434).
  await expect(page.locator('[src*="trustvox"], link[href*="trustvox"]')).toHaveCount(0)
})
