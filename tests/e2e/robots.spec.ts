import { expect, test } from '@playwright/test'

// T-1302 · REQ-13-02 (ADR 0011): CA-13-02 — o e2e roda com a configuração padrão, fora de
// produção (`NUXT_PUBLIC_INDEXAVEL` não é `true`): nenhuma página é indexável e o `robots.txt`
// bloqueia tudo. O lado de produção (indexável) é conferido em layers/shared/seo/robots.spec.ts.

test.describe('robots fora de produção', () => {
  for (const caminho of ['/', '/lojas/curitiba', '/p/3084/pneu', '/c/pneus-para-carros']) {
    test(`${caminho} leva "noindex, nofollow" no HTML do servidor`, async ({ request }) => {
      const html = await (await request.get(caminho)).text()

      const robots = [...html.matchAll(/<meta[^>]+name="robots"[^>]*>/g)].map((m) => m[0])
      expect(robots).toHaveLength(1)
      expect(robots[0]).toContain('content="noindex, nofollow"')
    })
  }

  test('/robots.txt responde texto com "Disallow: /"', async ({ request }) => {
    const resposta = await request.get('/robots.txt')

    expect(resposta.status()).toBe(200)
    expect(resposta.headers()['content-type']).toContain('text/plain')
    const texto = await resposta.text()
    expect(texto).toContain('User-agent: *')
    expect(texto).toMatch(/^Disallow: \/$/m)
  })
})
