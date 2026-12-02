import { execSync } from 'node:child_process'
import { expect, test } from '@playwright/test'
import { API_BASE } from './_api'
import { botaoDoCarrinho, esperarCarrinhoCarregado, minicart } from './_carrinho'

// T-1312 · REQ-13-11 (ADR 0003, critério 5 do PRD): CA-13-10 — trocar de backend é trocar a URL.
// Este arquivo só roda em `pnpm test:e2e:backend-externo` (playwright.config.ts), junto com TODOS
// os outros arquivos de tests/e2e/, que passam sem mudança. Aqui ficam as provas próprias da troca.

const EXTERNO = process.env.E2E_BACKEND_EXTERNO === '1'
const ORIGEM_DA_API = EXTERNO ? new URL(API_BASE).origin : ''

test.describe('troca de backend', () => {
  test.skip(!EXTERNO, 'só em pnpm test:e2e:backend-externo')

  test('a aplicação testada tem o mock interno desligado: /api/mock/navegacao responde 404', async ({
    request,
  }) => {
    const resposta = await request.get('http://localhost:3000/api/mock/navegacao')
    expect(resposta.status()).toBe(404)
  })

  test('no servidor (SSR), os dados vêm do backend falso: o HTML tem a navegação e o H1', async ({
    request,
  }) => {
    const html = await (await request.get('/')).text()

    // Com o mock interno desligado, a navegação (telefone da barra de topo) só pode ter vindo de fora.
    expect(html).toContain('(41) 3317-2251')
    expect(html).toMatch(/<h1\b/)
  })

  test('no navegador, todo pedido de dados sai para o backend falso, nenhum para a aplicação', async ({
    page,
  }) => {
    const paraAplicacao: string[] = []
    const paraBackend: string[] = []
    page.on('request', (pedido) => {
      const url = new URL(pedido.url())
      if (url.origin === 'http://localhost:3000' && url.pathname.startsWith('/api/')) {
        paraAplicacao.push(url.pathname)
      }
      if (url.origin === ORIGEM_DA_API) paraBackend.push(url.pathname)
    })
    await page.goto('/')
    await page.waitForLoadState('networkidle')

    expect(paraAplicacao).toEqual([])
    expect(paraBackend.some((caminho) => caminho.startsWith('/api/mock/produtos'))).toBe(true)
  })

  test('o carrinho funciona entre as duas origens (cookie de sessão com credenciais e CORS)', async ({
    page,
  }) => {
    await page.goto(
      '/p/3084/pneu-hankook-ventus-prime-2-k115-225-45-r17-91v-pneu-original-hyundai-i30-e-vw-golf',
    )
    await esperarCarrinhoCarregado(page)

    await page.locator('button.ts-compra__comprar').click()
    await expect(minicart(page)).toBeVisible()
    await expect(minicart(page)).toContainText('Hankook Ventus Prime 2')
    await page.keyboard.press('Escape')

    // Recarregando, o carrinho do backend falso continua o mesmo: o cookie foi e voltou.
    await page.reload()
    await esperarCarrinhoCarregado(page)
    await expect(botaoDoCarrinho(page)).toHaveAttribute('aria-label', /^Carrinho, [1-9]/)
  })

  test('a simulação de falha continua valendo: ?_falha=500 no backend falso mostra o estado de erro', async ({
    page,
  }) => {
    const resposta = await page.goto('/c/pneus-para-carros?_falha=500')

    expect(resposta?.status()).toBe(200)
    await expect(page.getByRole('button', { name: 'Tentar de novo' }).first()).toBeVisible()
  })

  test('com o backend fora do ar para o navegador, a Home mostra os estados de erro, não tela em branco', async ({
    page,
  }) => {
    await page.route(`${ORIGEM_DA_API}/**`, (rota) => rota.abort('connectionrefused'))
    await page.goto('/')
    await page.waitForLoadState('networkidle')

    await expect(page.locator('h1')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Tentar de novo' }).first()).toBeVisible()
  })

  test('nenhum arquivo do repositório mudou durante a execução', () => {
    const agora = execSync('git status --porcelain', { encoding: 'utf8' })
    expect(agora).toBe(process.env.E2E_GIT_STATUS_INICIAL)
  })
})
