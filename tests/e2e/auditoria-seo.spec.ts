import { expect, test } from '@playwright/test'
import { canonicas, meta, niveisDeTitulo, textoSemTags, tituloDoDocumento } from './_html'
import { PAGINAS_MODELO, type PaginaModelo } from './_paginas-modelo'

// T-1304 · REQ-13-01 (RNF-01, ADR 0011): CA-13-01 — SEO de toda página-modelo no HTML do servidor,
// por requisição direta (sem navegador, sem JavaScript). Lê a lista única de _paginas-modelo.ts.
// O e2e roda com a configuração padrão, então a canônica sai de `NUXT_PUBLIC_SITE_URL` (padrão
// `http://localhost:3000`, o mesmo endereço do servidor de teste).

const SITE = new URL(process.env.NUXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').origin
const htmlPorCaminho = new Map<string, string>()

async function htmlDe(
  request: import('@playwright/test').APIRequestContext,
  pagina: PaginaModelo,
): Promise<string> {
  const guardado = htmlPorCaminho.get(pagina.caminho)
  if (guardado) return guardado
  const resposta = await request.get(pagina.caminho)
  expect(resposta.status(), `${pagina.caminho} respondeu ${resposta.status()}`).toBe(pagina.status)
  const html = await resposta.text()
  htmlPorCaminho.set(pagina.caminho, html)
  return html
}

test('a lista de páginas-modelo tem a Home, 2 listagens, 3 produtos, Comparar, 2 políticas, Sobre nós, hub, 3 lojas, 5 do blog, a landing page e a 404', () => {
  const contagem = (tipo: PaginaModelo['tipo']) =>
    PAGINAS_MODELO.filter((p) => p.tipo === tipo).length

  expect(contagem('home')).toBe(1)
  expect(contagem('listagem')).toBe(2)
  expect(contagem('produto')).toBe(3)
  expect(contagem('comparar')).toBe(1)
  expect(contagem('politica')).toBe(2)
  expect(contagem('sobre-nos')).toBe(1)
  expect(contagem('hub')).toBe(1)
  expect(contagem('loja')).toBe(3)
  for (const tipo of ['blog', 'blog-categoria', 'artigo', 'autores', 'autor'] as const) {
    expect(contagem(tipo), tipo).toBe(1)
  }
  expect(contagem('landing-page')).toBe(1)
  expect(contagem('nao-encontrada')).toBe(1)
  expect(PAGINAS_MODELO.map((p) => p.caminho)).toContain('/lojas/curitiba-sem-banners')
})

for (const pagina of PAGINAS_MODELO) {
  test.describe(`${pagina.nome} (${pagina.caminho})`, () => {
    test('CA-13-01: tem exatamente um h1, e nenhum pulo de nível entre títulos', async ({
      request,
    }) => {
      const niveis = niveisDeTitulo(await htmlDe(request, pagina))

      expect(niveis.filter((n) => n === 1)).toHaveLength(1)
      for (let i = 1; i < niveis.length; i++) {
        expect(
          niveis[i]! - niveis[i - 1]!,
          `pulo de h${niveis[i - 1]} para h${niveis[i]}`,
        ).toBeLessThanOrEqual(1)
      }
    })

    test('title e descrição não vazios', async ({ request }) => {
      const html = await htmlDe(request, pagina)

      expect(tituloDoDocumento(html)).not.toBe('')
      if (pagina.status === 200) expect(meta(html, 'description') ?? '').not.toBe('')
    })

    test('canônica absoluta, no domínio do site, sem ordem, _falha nem _atraso', async ({
      request,
    }) => {
      const lista = canonicas(await htmlDe(request, pagina))
      if (pagina.status !== 200) {
        expect(lista).toEqual([])
        return
      }

      expect(lista).toHaveLength(1)
      const url = new URL(lista[0]!)
      expect(url.origin).toBe(SITE)
      for (const parametro of ['ordem', '_falha', '_atraso', 'utm_source']) {
        expect(url.searchParams.has(parametro)).toBe(false)
      }
    })

    test('o texto principal já está no HTML do servidor', async ({ request }) => {
      expect(textoSemTags(await htmlDe(request, pagina))).toContain(pagina.textoPrincipal)
    })

    test('html tem lang="pt-BR"', async ({ request }) => {
      expect(await htmlDe(request, pagina)).toMatch(/<html\b[^>]*\blang="pt-BR"/)
    })
  })
}

test('a canônica ignora ordem, _falha, _atraso e parâmetro de campanha pedidos na URL', async ({
  request,
}) => {
  const html = await (
    await request.get('/c/pneus-para-carros?ordem=menor-preco&_atraso=1&utm_source=x')
  ).text()

  expect(canonicas(html)).toEqual([`${SITE}/c/pneus-para-carros`])
})

test('title e descrição são diferentes entre páginas de tipos diferentes', async ({ request }) => {
  const porTipo = new Map<string, { titulo: string; descricao: string }>()
  for (const pagina of PAGINAS_MODELO.filter((p) => p.status === 200)) {
    if (porTipo.has(pagina.tipo)) continue
    const html = await htmlDe(request, pagina)
    porTipo.set(pagina.tipo, {
      titulo: tituloDoDocumento(html),
      descricao: meta(html, 'description') ?? '',
    })
  }
  const titulos = [...porTipo.values()].map((v) => v.titulo)
  const descricoes = [...porTipo.values()].map((v) => v.descricao)

  expect(new Set(titulos).size).toBe(titulos.length)
  expect(new Set(descricoes).size).toBe(descricoes.length)
})
