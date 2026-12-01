import { describe, expect, test } from 'vitest'
import { erroDeRede } from '#layers/shared'
import {
  osArtigosDaHome,
  osBannersDaHome,
  umaPaginaInicial,
} from '../domain/__fabricas__/pagina-inicial'
import { criarConteudoRepositoryFalso } from './__falsos__/conteudo-repository-falso'
import { obterPaginaInicial } from './obter-pagina-inicial'

// T-0901 · REQ-09-01, REQ-09-05, REQ-09-08, REQ-09-11, REQ-09-12, REQ-09-13, REQ-09-14: os blocos
// editoriais da Home (`home.json`), com os limites da tela (3 banners, 3 artigos).

describe('obterPaginaInicial', () => {
  test('devolve a PaginaInicial com banners, benefícios, entrega, segurança, blog, texto de apoio, perguntas e seo', async () => {
    const repositorio = criarConteudoRepositoryFalso()

    const resultado = await obterPaginaInicial(repositorio)

    if (!resultado.ok) throw new Error('esperava sucesso')
    const pagina = resultado.valor
    expect(pagina.banners).toHaveLength(3)
    expect(pagina.beneficios).toHaveLength(4)
    expect(pagina.entrega).toHaveLength(2)
    expect(pagina.seguranca).toHaveLength(4)
    expect(pagina.blog).toHaveLength(3)
    expect(pagina.faq).toHaveLength(6)
    expect(pagina.textoApoio.titulo).toBe(
      'Loja de pneus TireShop: referência em confiança e variedade desde 2001',
    )
    expect(pagina.seo.titulo).toBe(
      'TireShop: pneus novos com nota fiscal e garantia, em até 12x sem juros',
    )
    expect(repositorio.chamadas.total).toBe(1)
  })

  test('nunca entrega mais de 3 banners, mesmo que a porta mande 5', async () => {
    const repositorio = criarConteudoRepositoryFalso()
    const [a, b, c] = osBannersDaHome()
    repositorio.programarSucesso(umaPaginaInicial({ banners: [a!, b!, c!, a!, b!] }))

    const resultado = await obterPaginaInicial(repositorio)

    expect(resultado.ok && resultado.valor.banners.map((banner) => banner.id)).toEqual([
      'ofertas-aro',
      'frete-gratis',
      'lojas',
    ])
  })

  test('nunca entrega mais de 3 artigos do blog', async () => {
    const repositorio = criarConteudoRepositoryFalso()
    const artigos = osArtigosDaHome()
    repositorio.programarSucesso(umaPaginaInicial({ blog: [...artigos, ...artigos] }))

    const resultado = await obterPaginaInicial(repositorio)

    expect(resultado.ok && resultado.valor.blog).toHaveLength(3)
    expect(resultado.ok && resultado.valor.blog[0]?.titulo).toBe(
      'Pneu ressecado: causas, riscos e como identificar',
    )
  })

  test('listas vazias (sem banners, sem perguntas) são sucesso', async () => {
    const repositorio = criarConteudoRepositoryFalso()
    repositorio.programarSucesso(umaPaginaInicial({ banners: [], faq: [] }))

    const resultado = await obterPaginaInicial(repositorio)

    expect(resultado.ok).toBe(true)
    expect(resultado.ok && resultado.valor.banners).toEqual([])
    expect(resultado.ok && resultado.valor.faq).toEqual([])
  })

  test('erro de rede da porta sai como Result de falha, sem lançar', async () => {
    const repositorio = criarConteudoRepositoryFalso()
    repositorio.programarFalha(erroDeRede('tempo esgotado'))

    const resultado = await obterPaginaInicial(repositorio)

    expect(resultado).toMatchObject({ ok: false, erro: { tipo: 'ErroDeRede' } })
  })
})
