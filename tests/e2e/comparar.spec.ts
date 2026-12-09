import { expect, test } from '@playwright/test'
import { minicart } from './_carrinho'
import {
  abrirComparar,
  caixaDe,
  colunas,
  contador,
  etiquetas,
  itensDaLista,
  NOME_DO_3026,
  NOME_DO_4223,
  urlComP,
} from './_comparar'
import { texto } from './_produto'

// T-0814 · REQ-08-02, REQ-08-10, REQ-08-12, REQ-08-14, REQ-08-16, REQ-08-17: a página Comparar
// contra o mock, no computador (o celular e as entradas são da T-0815).

test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== 'computador', 'só roda no projeto computador (1440px)')
})

const TRES = ['3084', '3026', '4223'] as const

test.describe('sem JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('CA-08-01: o HTML do servidor traz o H1, "3 de 4 escolhidos", 3 etiquetas e 3 colunas na ordem', async ({
    page,
  }) => {
    await page.goto('/comparar?p=3084,3026,4223')

    await expect(page.locator('h1')).toHaveText('Comparar pneus')
    expect(texto(await contador(page).textContent())).toBe('3 de 4 escolhidos')
    await expect(etiquetas(page)).toHaveCount(3)
    await expect(colunas(page)).toHaveCount(3)
    await expect(colunas(page).locator('.ts-comp__marca')).toHaveText([
      'Hankook',
      'Bridgestone',
      'Firestone',
    ])
  })
})

test('CA-08-02: o melhor valor de cada linha está realçado; a linha do índice de carga, não', async ({
  page,
}) => {
  await abrirComparar(page, TRES)

  const melhores = (linha: string) => page.locator(`tr[data-linha="${linha}"] td.ts-comp__melhor`)
  await expect(melhores('precoAVista')).toHaveCount(1)
  expect(texto(await melhores('precoAVista').textContent())).toContain('R$ 445,55')
  await expect(melhores('precoAVista')).toHaveAttribute('data-id', '4223')
  await expect(melhores('indiceVelocidade')).toHaveCount(2)
  for (const celula of await melhores('indiceVelocidade').all()) {
    await expect(celula).toContainText('W: até 270 km/h')
  }
  await expect(melhores('treadwear')).toHaveAttribute('data-id', '3026')
  await expect(melhores('treadwear')).toContainText('380')
  await expect(melhores('nota')).toHaveAttribute('data-id', '3084')
  await expect(melhores('nota')).toContainText('4,9')
  await expect(melhores('indiceCarga')).toHaveCount(0)
})

test('CA-08-03: "Só as diferenças" esconde as 7 linhas iguais; INMETRO e ações continuam', async ({
  page,
}) => {
  await abrirComparar(page, TRES)
  const linhas = page.locator('table.ts-comp tbody tr')
  await expect(linhas).toHaveCount(17)

  await page.getByLabel('Só as diferenças').check()

  await expect(linhas).toHaveCount(10)
  const visiveis = await linhas.evaluateAll((trs) => trs.map((tr) => tr.getAttribute('data-linha')))
  expect(visiveis).toEqual([
    'precoAVista',
    'parcelado',
    'indiceVelocidade',
    'treadwear',
    'tracao',
    'temperatura',
    'desenho',
    'nota',
    'inmetro',
    'acoes',
  ])
})

test('CA-08-04: vindo do produto (?p=3084), o seletor abre na medida dele; marcar o Firestone mostra a tabela', async ({
  page,
}) => {
  await abrirComparar(page, ['3084'])

  await expect(page.locator('#comp-f-largura')).toHaveValue('225')
  await expect(page.locator('#comp-f-altura')).toHaveValue('45')
  await expect(page.locator('#comp-f-aro')).toHaveValue('17')
  await expect(itensDaLista(page)).toHaveCount(6)
  await expect(caixaDe(page, /Hankook Ventus Prime 2 K115/)).toBeChecked()
  expect(texto(await contador(page).textContent())).toBe('1 de 4 escolhidos')
  await expect(page.getByText('Escolha pelo menos 2 pneus para comparar.')).toBeVisible()

  await caixaDe(page, /Firestone F-700\+/).check()

  await expect(page).toHaveURL(urlComP(['3084', '4223']))
  await expect(colunas(page)).toHaveCount(2)
})

test('CA-08-05: os filtros de marca e de preço; sem pneu na combinação, a mensagem', async ({
  page,
}) => {
  await abrirComparar(page, ['3084'])

  await page.locator('#comp-f-marca').selectOption({ label: 'Hankook' })
  await expect(itensDaLista(page)).toHaveCount(1)
  await expect(itensDaLista(page)).toContainText('Hankook Ventus Prime 2 K115')

  await page.locator('#comp-f-marca').selectOption({ label: 'Todas as marcas' })
  await expect(itensDaLista(page)).toHaveCount(6)
  await page.locator('#comp-f-preco').selectOption({ label: 'Até R$ 450' })
  await expect(itensDaLista(page)).toHaveCount(2)
  const precos = await itensDaLista(page).locator('.ts-seletor__preco').allTextContents()
  expect(precos.map(texto).sort()).toEqual(
    ['R$ 401,85 à vista · nota 4,8', 'R$ 445,55 à vista · nota 4,8'].sort(),
  )

  // As contagens das facetas não deixam montar, pelos próprios selects, uma combinação sem pneu
  // (a opção sem pneu nem aparece). Aqui a resposta do mock vem sem itens, como a API devolveria.
  await page.route('**/api/mock/produtos?**', async (rota) => {
    const resposta = await rota.fetch()
    const corpo = (await resposta.json()) as Record<string, unknown>
    await rota.fulfill({ json: { ...corpo, itens: [], total: 0, totalPaginas: 1 } })
  })
  await page.locator('#comp-f-largura').selectOption({ label: 'Todas as larguras' })
  await expect(page.locator('.ts-seletor__nenhum')).toHaveText(
    'Nenhum pneu com esses filtros. Mude a largura, a altura, o aro, a marca ou o preço.',
  )
})

test('Ajuste do cliente (01/12): Largura, Altura e Aro são filtros separados, em cascata', async ({
  page,
}) => {
  await abrirComparar(page)

  const opcoes = (id: string) => page.locator(`#${id} option`).allTextContents()
  const larguras = (await opcoes('comp-f-largura')).slice(1)
  expect(larguras.length).toBeGreaterThan(3)
  expect(await opcoes('comp-f-altura')).toContain('45')
  expect(await opcoes('comp-f-aro')).toContain('17')
  const alturasAntes = await opcoes('comp-f-altura')
  const todos = await itensDaLista(page).count()

  await page.locator('#comp-f-largura').selectOption({ label: '225' })
  await expect.poll(() => itensDaLista(page).count()).toBeLessThan(todos)
  for (const nome of await itensDaLista(page).locator('.ts-seletor__marca').allTextContents()) {
    expect(nome).toContain(' 225/')
  }
  // a altura só oferece o que existe com a largura 225
  await expect
    .poll(async () => (await opcoes('comp-f-altura')).length)
    .toBeLessThan(alturasAntes.length)

  await page.locator('#comp-f-altura').selectOption({ label: '45' })
  await page.locator('#comp-f-aro').selectOption({ label: '17' })
  await expect(itensDaLista(page)).toHaveCount(6)
  await expect(itensDaLista(page).locator('.ts-seletor__marca').first()).toContainText('225/45 R17')
})

test('Ajuste do cliente (01/12): só aparecem na lista pneus com estoque', async ({ page }) => {
  await abrirComparar(page, ['3084'])
  await expect(itensDaLista(page)).toHaveCount(6)

  // A primeira carga vem do servidor; a seguinte, do navegador, onde a resposta pode ser trocada.
  await page.route('**/api/mock/produtos?**', async (rota) => {
    const resposta = await rota.fetch()
    const corpo = (await resposta.json()) as { itens: Record<string, unknown>[] }
    corpo.itens[0]!.disponibilidade = 'sem_estoque'
    await rota.fulfill({ json: corpo })
  })
  await page.locator('#comp-f-marca').selectOption({ label: 'Hankook' })
  await page.locator('#comp-f-marca').selectOption({ label: 'Todas as marcas' })

  await expect(itensDaLista(page)).toHaveCount(5)
  await expect(page.locator('.ts-seletor__lista')).not.toContainText('Sem estoque')
})

test('CA-08-06: com 4 escolhidos, as caixas dos outros ficam desativadas; ao remover um, voltam', async ({
  page,
}) => {
  await abrirComparar(page, ['3084', '3026', '4223', '3343'])

  expect(texto(await contador(page).textContent())).toBe('4 de 4 escolhidos')
  await expect(caixaDe(page, /Turanza 6/)).toBeDisabled()
  await expect(caixaDe(page, /Prinx HZ1/)).toBeDisabled()
  await expect(caixaDe(page, /Firestone F-700\+/)).toBeEnabled()

  await page
    .getByRole('button', { name: 'Remover Firestone F-700+ 225/45 R17 91W da comparação' })
    .click()

  await expect(caixaDe(page, /Turanza 6/)).toBeEnabled()
  expect(texto(await contador(page).textContent())).toBe('3 de 4 escolhidos')
})

test('CA-08-07: Remover tira a coluna, a etiqueta e o código da URL; "Limpar a escolha" esvazia', async ({
  page,
}) => {
  await abrirComparar(page, TRES)

  await page.getByRole('button', { name: `Remover ${NOME_DO_3026} da comparação` }).click()

  await expect(colunas(page)).toHaveCount(2)
  await expect(etiquetas(page)).toHaveCount(2)
  await expect(etiquetas(page)).not.toContainText(['Bridgestone'])
  await expect(page).toHaveURL(urlComP(['3084', '4223']))

  await page.getByRole('button', { name: 'Limpar a escolha' }).click()

  await expect(page).toHaveURL(/\/comparar$/)
  await expect(contador(page)).toHaveText(/0\s+de 4 escolhidos/)
  await expect(page.getByText('Escolha pelo menos 2 pneus para comparar.')).toBeVisible()
  await expect(page.locator('table.ts-comp')).toHaveCount(0)
})

test('CA-08-08: com medidas diferentes, o aviso aparece, anunciado a leitores de tela', async ({
  page,
}) => {
  await abrirComparar(page, ['3084', '2715'])

  const aviso = page.locator('.ts-comparar__aviso')
  await expect(aviso).toBeVisible()
  await expect(aviso).toHaveAttribute('role', 'status')
  expect(texto(await aviso.textContent())).toBe(
    'Atenção: são medidas diferentes. Compare só pneus que servem no mesmo veículo.',
  )

  await abrirComparar(page, TRES)
  await expect(aviso).toBeHidden()
})

test('CA-08-09: a escolha sobrevive à navegação e volta pelo "Comparar pneus" do rodapé', async ({
  page,
}) => {
  await abrirComparar(page, ['3084', '4223'])
  await page.goto('/')
  await page.waitForLoadState('networkidle')

  await page.locator('footer').getByRole('link', { name: 'Comparar pneus' }).click()

  await expect(page).toHaveURL(urlComP(['3084', '4223']))
  await expect(colunas(page)).toHaveCount(2)
})

test('CA-08-11: "Qual escolher?" com os três destaques e o acordeão centralizado', async ({
  page,
}) => {
  await abrirComparar(page, TRES)

  const ajuda = page.locator('.ts-comparar__ajuda')
  const qual = ajuda.getByRole('button', { name: 'Qual escolher?' })
  if ((await qual.getAttribute('aria-expanded')) !== 'true') await qual.click()
  const itens = (await ajuda.locator('.ts-comparar__resumo-lista li').allTextContents()).map(texto)
  expect(itens[0]).toMatch(/^Menor preço: .*Firestone F-700\+.*\(R\$ 445,55 à vista\)$/)
  expect(itens[1]).toMatch(/^Melhor avaliado: .*Hankook.*\(4,9 de 5\)$/)
  expect(itens[2]).toMatch(/^Maior índice de carga: /)
  await expect(ajuda.locator('.ts-comparar__nota')).toHaveText(
    'Resumo ilustrativo, calculado só sobre os pneus escolhidos.',
  )
  const [caixa, pagina] = await Promise.all([
    ajuda.boundingBox(),
    page.locator('.ts-comparar').boundingBox(),
  ])
  expect(
    Math.abs(caixa!.x + caixa!.width / 2 - (pagina!.x + pagina!.width / 2)),
  ).toBeLessThanOrEqual(2)
})

test('?p=3084,9999,4223 mostra 2 colunas e corrige a URL para ?p=3084,4223', async ({ page }) => {
  await abrirComparar(page, ['3084', '9999', '4223'])

  await expect(colunas(page)).toHaveCount(2)
  await expect(page).toHaveURL(urlComP(['3084', '4223']))
  await expect(etiquetas(page)).toHaveCount(2)
})

test('com ?_falha=500 em /produtos/comparar, o seletor continua usável e a tabela mostra "Tentar de novo"', async ({
  page,
}) => {
  await abrirComparar(page, ['3084'])
  await page.route('**/api/mock/produtos/comparar?**', (rota) =>
    rota.continue({ url: `${rota.request().url()}&_falha=500` }),
  )

  await caixaDe(page, /Firestone F-700\+/).check()

  const erro = page.locator('.ts-comparar__erro')
  await expect(erro.getByRole('button', { name: 'Tentar de novo' })).toBeVisible()
  await expect(etiquetas(page)).toHaveCount(2)
  await caixaDe(page, /Turanza T005/).check()
  await expect(etiquetas(page)).toHaveCount(3)

  await page.unroute('**/api/mock/produtos/comparar?**')
  await erro.getByRole('button', { name: 'Tentar de novo' }).click()
  await expect(colunas(page)).toHaveCount(3)
})

test('Comprar em uma coluna adiciona 1 unidade daquele pneu e abre o minicart', async ({
  page,
}) => {
  await abrirComparar(page, ['3084', '4223'])

  await page.getByRole('button', { name: `Comprar ${NOME_DO_4223}`, exact: true }).click()

  const painel = minicart(page)
  await expect(painel).toBeVisible()
  await expect(painel.locator('.ts-minicart__aviso')).toHaveText(`Adicionado: ${NOME_DO_4223}`)
  await expect(painel.locator('.ts-minicart__item')).toHaveCount(1)
  await expect(painel.locator('.ts-minicart__item')).toContainText('Firestone F-700+')
})

test('metadados: migalhas, filtro compacto, título, canônica sem ?p e noindex com ?p; sem banner nem faixa', async ({
  page,
}) => {
  await abrirComparar(page, TRES)

  await expect(page).toHaveTitle('Comparar pneus | TireShop')
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/comparar$/)
  // T-1302 (REQ-13-02): o e2e roda fora de produção (NUXT_PUBLIC_INDEXAVEL não é `true`), então
  // toda página leva `noindex, nofollow`; o `noindex, follow`/`index, follow` que o Comparar pede
  // continua conferido em metadados-do-comparar.spec.ts e cabeca.spec.ts.
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow')
  await expect(page.locator('.ts-migalhas')).toContainText('Comparar pneus')
  await expect(page.locator('.ts-filtro-compacto')).toHaveCount(1)
  await expect(page.locator('.ts-banner')).toHaveCount(0)
  await expect(page.locator('#avaliacoes')).toHaveCount(0)

  // Sem `?p` e sem sessão (a sessão traria a escolha de volta para a URL).
  await page.evaluate(() => sessionStorage.clear())
  await abrirComparar(page)
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow')
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/comparar$/)
})
