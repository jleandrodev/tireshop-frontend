import { expect, test, type Page } from '@playwright/test'
import { abrirSecao, botaoVerMais, listaDeAvaliacoes, secaoDeAvaliacoes } from './_avaliacoes'
import { conferirInvariantes } from './_invariantes'
import { abrirProduto, rolarAteOFim } from './_produto'

// T-0712 · REQ-07-03, REQ-07-04, REQ-07-05, REQ-07-07: a seção de avaliações passa nos
// invariantes comuns e nas regras de `_produto` do tools/hifi/verify.py, nos dois tamanhos, nos
// produtos 3084 (31 avaliações) e 3016 (12 avaliações).

const PRODUTOS = [
  { id: '3084', total: 31 },
  { id: '3016', total: 12 },
] as const

function trilho(page: Page) {
  return secaoDeAvaliacoes(page).locator('.ts-carrossel__trilho')
}

async function posicaoDoTrilho(page: Page): Promise<number> {
  return trilho(page).evaluate((el) => el.scrollLeft)
}

for (const { id, total } of PRODUTOS) {
  test.describe(`produto ${id}`, () => {
    test('conferirInvariantes(page) passa com a seção carregada e depois de dois "Ver mais"', async ({
      page,
    }) => {
      test.slow()
      await abrirProduto(page, id)
      await abrirSecao(page)
      await rolarAteOFim(page)
      await expect(conferirInvariantes(page)).resolves.toBeUndefined()

      for (let vez = 0; vez < 2 && (await botaoVerMais(page).count()) > 0; vez++) {
        const antes = await listaDeAvaliacoes(page).count()
        await botaoVerMais(page).click()
        await expect(listaDeAvaliacoes(page)).not.toHaveCount(antes)
      }
      await expect(conferirInvariantes(page)).resolves.toBeUndefined()
    })

    test('regras de _produto: o carrossel tem 6 depoimentos; a lista abre com até 5; cada "Ver mais" mostra mais 5, até o total', async ({
      page,
    }) => {
      await abrirProduto(page, id)
      await abrirSecao(page)

      await expect(secaoDeAvaliacoes(page).locator('figure.ts-depoimento')).toHaveCount(6)
      await expect(listaDeAvaliacoes(page)).toHaveCount(Math.min(5, total - 6))
      let esperado = Math.min(5, total - 6)
      while ((await botaoVerMais(page).count()) > 0) {
        await botaoVerMais(page).click()
        esperado = Math.min(esperado + 5, total - 6)
        await expect(listaDeAvaliacoes(page)).toHaveCount(esperado)
      }
      expect(esperado).toBe(total - 6)
    })

    test('o carrossel não anda sozinho em 6 segundos; as setas e o teclado movem o trilho', async ({
      page,
    }) => {
      test.slow()
      await abrirProduto(page, id)
      await abrirSecao(page)

      const inicio = await posicaoDoTrilho(page)
      await page.waitForTimeout(6000)
      expect(await posicaoDoTrilho(page)).toBe(inicio)

      await secaoDeAvaliacoes(page).getByRole('button', { name: 'Próximo' }).click()
      await expect.poll(() => posicaoDoTrilho(page)).toBeGreaterThan(inicio)

      await secaoDeAvaliacoes(page).getByRole('button', { name: 'Anterior' }).click()
      await expect.poll(() => posicaoDoTrilho(page)).toBe(inicio)

      await trilho(page).focus()
      await page.keyboard.press('ArrowRight')
      await expect.poll(() => posicaoDoTrilho(page)).toBeGreaterThan(inicio)
    })

    test('o botão "Ver mais" e as setas têm pelo menos 44 px', async ({ page }) => {
      await abrirProduto(page, id)
      await abrirSecao(page)

      const alvos = [
        botaoVerMais(page),
        secaoDeAvaliacoes(page).locator('.ts-carrossel__seta').first(),
        secaoDeAvaliacoes(page).locator('.ts-carrossel__seta').last(),
      ]
      for (const alvo of alvos) {
        const caixa = (await alvo.boundingBox())!
        expect(Math.min(caixa.width, caixa.height)).toBeGreaterThanOrEqual(44)
      }
    })
  })
}

test.describe('em 390 px', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'celular', 'só no celular')
  })

  test('CA-07-06: "Ver mais" em largura total, a nota acima do carrossel e sem rolagem horizontal', async ({
    page,
  }) => {
    await abrirProduto(page, '3084')
    await abrirSecao(page)
    await botaoVerMais(page).scrollIntoViewIfNeeded()

    const [botao, bloco] = await Promise.all([
      botaoVerMais(page).boundingBox(),
      secaoDeAvaliacoes(page).locator('.ts-avaliacoes').boundingBox(),
    ])
    expect(Math.abs(botao!.width - bloco!.width)).toBeLessThanOrEqual(1)
    const [nota, carrossel] = await Promise.all([
      secaoDeAvaliacoes(page).locator('.ts-nota').boundingBox(),
      secaoDeAvaliacoes(page).locator('.ts-depoimentos').boundingBox(),
    ])
    expect(nota!.y + nota!.height).toBeLessThanOrEqual(carrossel!.y)
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      ),
    ).toBe(false)
  })
})

test.describe('em 1440 px', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'computador', 'só no computador')
  })

  test('a seção fica na coluna de 900 px, centralizada, com dois depoimentos visíveis', async ({
    page,
  }) => {
    await abrirProduto(page, '3084')
    await abrirSecao(page)

    const [secao, container] = await Promise.all([
      secaoDeAvaliacoes(page).boundingBox(),
      page.locator('.ts-produto').boundingBox(),
    ])
    expect(Math.round(secao!.width)).toBe(900)
    expect(
      Math.abs(secao!.x + secao!.width / 2 - (container!.x + container!.width / 2)),
    ).toBeLessThanOrEqual(2)

    const caixaDoTrilho = (await trilho(page).boundingBox())!
    const caixas = await secaoDeAvaliacoes(page)
      .locator('figure.ts-depoimento')
      .evaluateAll((els) =>
        els.map((el) => {
          const r = el.getBoundingClientRect()
          return { x: r.x, direita: r.right }
        }),
      )
    const visiveis = caixas.filter(
      (c) => c.x >= caixaDoTrilho.x - 1 && c.direita <= caixaDoTrilho.x + caixaDoTrilho.width + 1,
    )
    expect(visiveis.length).toBe(2)
  })
})
