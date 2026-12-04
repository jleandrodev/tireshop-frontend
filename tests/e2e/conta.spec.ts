import { expect, test, type Page } from '@playwright/test'
import { conferirInvariantes, carregarImagensPreguicosas } from './_invariantes'
import { DEMONSTRACAO, entrarNaDemonstracao } from './_conta'

// T-1439..T-1442 · REQ-14-09..REQ-14-12: a área logada de ponta a ponta, no computador e no
// celular, contra o mock.

function noCelular(page: Page): boolean {
  return (page.viewportSize()?.width ?? 0) < 900
}

async function entrarPelaTela(page: Page): Promise<void> {
  await page.locator('form.ts-form').getByLabel('E-mail').fill(DEMONSTRACAO.email)
  await page.getByLabel('Senha', { exact: true }).fill(DEMONSTRACAO.senha)
  await page.locator('form.ts-form button[type="submit"]').click()
}

/** O cabeçalho só mostra o nome depois que o navegador lê a sessão. */
async function cabecalhoDe(page: Page, nome: string): Promise<void> {
  await expect(page.locator('header .ts-header__conta--logada')).toContainText(`Olá, ${nome}`)
}

function cadastroUnico() {
  const marca = `${Date.now()}${Math.floor(Math.random() * 1000)}`
  return {
    nome: 'Joana Teste',
    email: `joana${marca}@exemplo.com.br`,
    cpf: '529.982.247-25',
    telefone: '41988887777',
    senha: 'segredo123',
  }
}

test.describe('entrar e sair (REQ-14-09)', () => {
  test('a tela de login não mostra credencial; a conta de demonstração entra', async ({ page }) => {
    await page.goto('/entrar')
    await page.waitForLoadState('networkidle')

    await expect(page.locator('main')).not.toContainText(DEMONSTRACAO.senha)
    await expect(page.locator('main')).not.toContainText(DEMONSTRACAO.email)
    await entrarPelaTela(page)

    await expect(page).toHaveURL(/\/minha-conta$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Visão geral')
    await cabecalhoDe(page, 'Marina')
  })

  test('senha errada mostra a recusa e fica no login', async ({ page }) => {
    await page.goto('/entrar')
    await page.waitForLoadState('networkidle')
    await page.locator('form.ts-form').getByLabel('E-mail').fill(DEMONSTRACAO.email)
    await page.getByLabel('Senha', { exact: true }).fill('errada123')
    await page.locator('form.ts-form button[type="submit"]').click()

    await expect(page.getByRole('alert')).toHaveText('E-mail ou senha incorretos.')
    await expect(page).toHaveURL(/\/entrar$/)
  })

  test('sem sessão, "Meus Pedidos" leva ao login e, depois dele, aos pedidos', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    if (noCelular(page)) {
      await page.goto('/minha-conta/pedidos')
    } else {
      await page.getByRole('navigation', { name: 'Atalhos' }).getByText('Meus Pedidos').click()
    }

    await expect(page).toHaveURL(/\/entrar\?voltar=(%2F|\/)minha-conta(%2F|\/)pedidos$/)
    await page.waitForLoadState('networkidle')
    await entrarPelaTela(page)

    await expect(page).toHaveURL(/\/minha-conta\/pedidos$/)
    await expect(page.locator('.ts-pedido')).toHaveCount(5)
  })

  test('o servidor redireciona a conta sem sessão e não a deixa em cache', async ({ request }) => {
    const resposta = await request.get('/minha-conta/dados', { maxRedirects: 0 })
    expect(resposta.status()).toBe(302)
    expect(resposta.headers()['location']).toBe('/entrar?voltar=/minha-conta/dados')

    const login = await request.get('/entrar')
    expect(login.headers()['cache-control']).toContain('no-store')
    expect(await login.text()).toContain('noindex')
  })

  test('com sessão, o login redireciona para a conta e as páginas vêm do servidor', async ({
    page,
  }) => {
    await entrarNaDemonstracao(page)

    const resposta = await page.request.get('/minha-conta/pedidos')
    expect(resposta.headers()['cache-control']).toContain('no-store')
    expect(await resposta.text()).toContain('TS-100377')
    await page.goto('/entrar')
    await expect(page).toHaveURL(/\/minha-conta$/)
  })

  test('a página com cache sai do servidor sem o nome de ninguém', async ({ page }) => {
    await entrarNaDemonstracao(page)

    const resposta = await page.request.get('/sobre-nos')

    expect(await resposta.text()).not.toContain('Marina')
    await page.goto('/sobre-nos')
    await cabecalhoDe(page, 'Marina')
  })

  test('Sair encerra a sessão e o cabeçalho volta a "Entrar"', async ({ page }) => {
    await entrarNaDemonstracao(page)
    await page.goto('/minha-conta')
    await page.waitForLoadState('networkidle')

    await page.getByRole('navigation', { name: 'Minha conta' }).getByText('Sair').click()

    await expect(page).toHaveURL(/\/entrar$/)
    await expect(page.locator('header .ts-header__conta--logada')).toHaveCount(0)
    await page.goto('/minha-conta')
    await expect(page).toHaveURL(/\/entrar\?voltar=/)
  })

  test('menu do celular: "Entrar ou criar conta" e, logado, "Sair"', async ({ page }) => {
    test.skip(!noCelular(page), 'a gaveta é do celular')
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await page.getByRole('button', { name: 'Abrir menu' }).click()
    await page.getByRole('link', { name: 'Entrar ou criar conta' }).click()
    await expect(page).toHaveURL(/\/entrar$/)
    await page.waitForLoadState('networkidle')
    await entrarPelaTela(page)
    await expect(page).toHaveURL(/\/minha-conta$/)

    await page.getByRole('button', { name: 'Abrir menu' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Sair' }).click()
    await expect(page).toHaveURL(/\/entrar$/)
  })

  test('nada pessoal vai para o armazenamento do navegador, e o cookie é HttpOnly', async ({
    page,
    context,
  }) => {
    await page.goto('/entrar')
    await page.waitForLoadState('networkidle')
    await entrarPelaTela(page)
    await expect(page).toHaveURL(/\/minha-conta$/)

    const guardado = await page.evaluate(
      () => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }),
    )
    expect(guardado).not.toMatch(/Marina|exemplo\.com|Tireshop@123/)
    const cookie = (await context.cookies()).find((c) => c.name === 'ts_conta')
    expect(cookie?.httpOnly).toBe(true)
  })
})

test.describe('cadastro e recuperação (REQ-14-09)', () => {
  test('criar conta entra nela, sem pedidos', async ({ page }) => {
    const dados = cadastroUnico()
    await page.goto('/entrar?aba=cadastro')
    await page.waitForLoadState('networkidle')
    await page.getByLabel('Nome completo').fill(dados.nome)
    await page.locator('form.ts-form').getByLabel('E-mail').fill(dados.email)
    await page.getByLabel('CPF').fill(dados.cpf)
    await page.getByLabel('Telefone com DDD').fill(dados.telefone)
    await page.getByLabel(/Crie uma senha/).fill(dados.senha)
    await page.locator('form.ts-form button[type="submit"]').click()

    await expect(page).toHaveURL(/\/minha-conta$/)
    await expect(page.getByText('Você ainda não fez pedidos')).toBeVisible()
    await cabecalhoDe(page, 'Joana')
  })

  test('recuperar a senha confirma sem dizer se a conta existe', async ({ page }) => {
    await page.goto('/recuperar-senha')
    await page.waitForLoadState('networkidle')
    await page.getByLabel('E-mail da conta').fill('ninguem@exemplo.com.br')
    await page.getByRole('button', { name: 'Enviar instruções' }).click()

    await expect(page.getByRole('status').filter({ hasText: 'Se este e-mail' })).toBeVisible()
  })
})

test.describe('pedidos (REQ-14-10, REQ-14-11)', () => {
  test('a lista filtra por situação e o detalhe mostra caminho, documentos e valores', async ({
    page,
  }) => {
    await entrarNaDemonstracao(page)
    await page.goto('/minha-conta/pedidos')
    await page.waitForLoadState('networkidle')

    await page.getByRole('link', { name: 'Entregues' }).click()
    await expect(page.locator('.ts-pedido')).toHaveCount(1)
    await page.getByRole('link', { name: 'Em andamento' }).click()
    await expect(page.locator('.ts-pedido')).toHaveCount(3)

    await page.getByRole('link', { name: 'Ver detalhes do pedido TS-100377' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pedido TS-100377')
    await expect(page.locator('.ts-trilha [aria-current="step"]')).toContainText('Em transporte')
    await expect(page.getByRole('link', { name: /Baixar Nota Fiscal/ })).toBeVisible()
    await expect(page.getByText('Termo de Garantia: em preparação')).toBeVisible()
    await expect(page.locator('.ts-valores__total')).toContainText(/R\$\s2\.010,20/)
  })

  test('pedido que não existe é "Página não encontrada"', async ({ page }) => {
    await entrarNaDemonstracao(page)
    const resposta = await page.goto('/minha-conta/pedidos/TS-000000')

    expect(resposta?.status()).toBe(404)
  })

  test('falha da API mostra o estado de erro, sem mandar ao login', async ({ page }) => {
    await entrarNaDemonstracao(page)
    // Parte de uma tela que não lê os pedidos, para a lista ter de ir à API.
    await page.goto('/minha-conta/dados')
    await page.waitForLoadState('networkidle')
    await page.route('**/conta/pedidos', (rota) => rota.fulfill({ status: 500, body: '{}' }))

    await page.getByRole('navigation', { name: 'Minha conta' }).getByText('Meus pedidos').click()

    await expect(page.getByRole('button', { name: 'Tentar de novo' })).toBeVisible()
  })
})

test.describe('dados e endereços (REQ-14-12)', () => {
  test('salvar o nome muda o cabeçalho; incluir e remover um endereço', async ({ page }) => {
    await entrarNaDemonstracao(page)
    await page.goto('/minha-conta/dados')
    await page.waitForLoadState('networkidle')
    await page.getByLabel('Nome completo').fill('Renata Exemplo')
    await page.getByRole('button', { name: 'Salvar dados' }).click()
    await expect(page.getByText('Dados salvos.')).toBeVisible()
    await cabecalhoDe(page, 'Renata')

    await page.getByRole('navigation', { name: 'Minha conta' }).getByText('Endereços').click()
    await expect(page.locator('.ts-endereco')).toHaveCount(2)
    await page.getByRole('button', { name: 'Novo endereço' }).click()
    await page.getByLabel('Nome do endereço').fill('Sítio')
    await page.getByLabel('Quem recebe').fill('Renata Exemplo')
    await page.getByLabel('CEP').fill('83000-000')
    await page.getByLabel('Rua ou avenida').fill('Estrada do Exemplo')
    await page.getByLabel('Número').fill('s/n')
    await page.getByLabel('Bairro').fill('Rural')
    await page.getByLabel('Cidade').fill('São José dos Pinhais')
    await page.getByLabel('UF').selectOption('PR')
    await page.getByRole('button', { name: 'Salvar endereço' }).click()
    await expect(page.locator('.ts-endereco')).toHaveCount(3)

    await page.getByRole('button', { name: 'Remover o endereço Sítio' }).click()
    await page.getByRole('button', { name: 'Sim, remover' }).click()
    await expect(page.locator('.ts-endereco')).toHaveCount(2)
  })
})

test.describe('invariantes das telas da conta', () => {
  for (const caminho of [
    '/entrar',
    '/entrar?aba=cadastro',
    '/recuperar-senha',
    '/minha-conta',
    '/minha-conta/pedidos',
    '/minha-conta/pedidos/TS-100377',
    '/minha-conta/dados',
    '/minha-conta/enderecos',
  ]) {
    test(`${caminho}`, async ({ page }) => {
      if (caminho.startsWith('/minha-conta')) await entrarNaDemonstracao(page)
      const erros: string[] = []
      page.on('console', (m) => {
        if (/hydration/i.test(m.text())) erros.push(m.text())
      })
      await page.goto(caminho)
      await carregarImagensPreguicosas(page)

      await conferirInvariantes(page)
      expect(erros).toEqual([])
    })
  }
})
