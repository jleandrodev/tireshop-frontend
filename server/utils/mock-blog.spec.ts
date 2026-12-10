import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { responderArtigoDoBlog } from '../api/mock/blog/artigos/[slug].get'
import { responderEnvioDeAvaliacao } from '../api/mock/blog/artigos/[slug]/avaliacoes.post'
import {
  lerBlogBase,
  montarArtigoDoBlog,
  montarArtigosDoBlog,
  montarAvaliacoesDoArtigo,
  montarCategoriasDoBlog,
  montarPaginaDoBlog,
  montarSitemapDoBlog,
} from './mock-blog'

// T-1611, T-1612 · REQ-16-01, REQ-16-05
const pedido = { query: {}, instancia: '/api/mock/blog' }

const ABERTO_EM = Date.UTC(2026, 11, 8, 14, 30, 0)
const DEPOIS_DE_4S = ABERTO_EM + 4000
const envioValido = {
  nome: 'Marina',
  email: 'marina@exemplo.com.br',
  nota: 4,
  comentario: 'Bom.',
  website: '',
  renderizadoEm: '2026-12-08T14:30:00.000Z',
}

describe('o blog do mock', () => {
  test('tem artigos reais nas 6 categorias, com capa local e slug que não é reservado', async () => {
    const base = await lerBlogBase()

    expect(base.artigos.length).toBeGreaterThanOrEqual(20)
    expect(new Set(base.artigos.map((artigo) => artigo.categoria)).size).toBe(6)
    for (const artigo of base.artigos) {
      expect(['categoria', 'autores', 'autor']).not.toContain(artigo.slug)
      expect(existsSync(join('public', artigo.imagem.src))).toBe(true)
    }
  })

  test('todo link interno do corpo aponta para um artigo que existe', async () => {
    const base = await lerBlogBase()
    const slugs = new Set(base.artigos.map((artigo) => artigo.slug))

    const citados = [...JSON.stringify(base.artigos).matchAll(/\/blog\/([a-z0-9-]+)\\"/g)]

    for (const [, slug] of citados) expect(slugs).toContain(slug)
  })

  test('filtra, ordena do mais novo para o mais antigo e pagina', async () => {
    const base = await lerBlogBase()

    const pneus = montarArtigosDoBlog(base, { categoria: 'pneus', porPagina: '2', pagina: '2' })
    const todos = montarArtigosDoBlog(base, {})
    const datas = todos.itens.map((artigo) => artigo.publicadoEm)

    expect(pneus).toMatchObject({ pagina: 2, porPagina: 2, total: 10, totalPaginas: 5 })
    expect(datas).toEqual([...datas].sort().reverse())
    expect(montarArtigosDoBlog(base, { autor: 'ninguem' })).toMatchObject({ total: 0 })
  })

  // T-2001 · REQ-20-01
  test('CA-20-01: pelo menos 20 artigos reais, com capa e imagens do corpo locais', async () => {
    const base = await lerBlogBase()
    const todos = montarArtigosDoBlog(base, { porPagina: '48' })
    const imagensDoCorpo = base.artigos.flatMap((artigo) =>
      artigo.blocos.flatMap((bloco) => {
        const { tipo, imagem } = bloco as { tipo: string; imagem?: { src: string } }
        return tipo === 'imagem' && imagem ? [imagem.src] : []
      }),
    )

    expect(todos.total).toBeGreaterThanOrEqual(20)
    expect(new Set(todos.itens.map((artigo) => artigo.categoria.slug)).size).toBe(6)
    expect(imagensDoCorpo.length).toBeGreaterThan(0)
    for (const src of imagensDoCorpo) expect(existsSync(join('public', src))).toBe(true)
  })

  // T-2002 · REQ-20-02
  test('a busca casa o termo no título e no resumo, sem acento e sem caixa', async () => {
    const base = await lerBlogBase()

    const calibragem = montarArtigosDoBlog(base, { busca: 'CALIBRAGEM' })
    const comAcento = montarArtigosDoBlog(base, { busca: 'nitrogênio' })
    const semAcento = montarArtigosDoBlog(base, { busca: 'nitrogenio' })

    expect(calibragem.total).toBeGreaterThan(0)
    for (const artigo of calibragem.itens) {
      expect(`${artigo.titulo} ${artigo.resumo}`.toLowerCase()).toContain('calibragem')
    }
    expect(semAcento.total).toBe(comAcento.total)
    expect(montarArtigosDoBlog(base, { busca: 'zzz-nada' })).toMatchObject({ total: 0, itens: [] })
    expect(montarArtigosDoBlog(base, { busca: '  ' }).total).toBe(base.artigos.length)
  })

  // T-2003 · REQ-20-03
  test('cada categoria traz o total de artigos dela', async () => {
    const base = await lerBlogBase()
    const totais = Object.fromEntries(
      montarCategoriasDoBlog(base).itens.map((categoria) => [categoria.slug, categoria.total]),
    )

    expect(totais.pneus).toBe(10)
    expect(Object.values(totais).reduce((soma, n) => soma + n, 0)).toBe(base.artigos.length)
    expect(montarPaginaDoBlog(base).categorias).toEqual(montarCategoriasDoBlog(base).itens)
  })

  test('as avaliações são ilustrativas; sem nenhuma, não há média', async () => {
    const base = await lerBlogBase()

    expect(montarAvaliacoesDoArtigo(base, 'pneu-ressecado', 2)).toMatchObject({
      ilustrativo: true,
      pagina: 2,
      total: 7,
      resumo: { total: 7, totalComentarios: 5 },
    })
    expect(montarAvaliacoesDoArtigo(base, 'rodizio-de-pneus', 1)!.resumo.media).toBeNull()
    expect(montarAvaliacoesDoArtigo(base, 'nao-existe', 1)).toBeUndefined()
  })

  test('a home aponta destaque e mais lidos; o sitemap lista os três tipos', async () => {
    const base = await lerBlogBase()

    expect(montarPaginaDoBlog(base).destaque!.slug).toBe('pneu-ressecado')
    expect(montarPaginaDoBlog(base).maisLidos).toHaveLength(5)
    expect(new Set(montarSitemapDoBlog(base).itens.map((item) => item.tipo))).toEqual(
      new Set(['artigo', 'categoria', 'autor']),
    )
  })

  test('artigo inexistente é 404; o envio responde sem guardar', async () => {
    const antes = JSON.stringify(await lerBlogBase())

    expect(await responderArtigoDoBlog({ ...pedido, slug: 'nao-existe' })).toMatchObject({
      tipo: 'falha',
      status: 404,
    })
    expect(
      await responderEnvioDeAvaliacao({ ...pedido, slug: 'nao-existe', corpo: {} }),
    ).toMatchObject({ tipo: 'falha', status: 404 })
    expect(
      await responderEnvioDeAvaliacao({ ...pedido, slug: 'pneu-ressecado', corpo: { nota: 9 } }),
    ).toMatchObject({ tipo: 'invalido' })
    expect(
      await responderEnvioDeAvaliacao({
        ...pedido,
        slug: 'pneu-ressecado',
        corpo: envioValido,
        agora: DEPOIS_DE_4S,
      }),
    ).toMatchObject({ tipo: 'ok' })
    expect(JSON.stringify(await lerBlogBase())).toBe(antes)
  })

  // T-1802 · REQ-18-05
  const recusas = async (corpo: Record<string, unknown>, agora = DEPOIS_DE_4S) => {
    const resposta = await responderEnvioDeAvaliacao({
      ...pedido,
      slug: 'pneu-ressecado',
      corpo: { ...envioValido, ...corpo },
      agora,
    })
    return resposta.tipo === 'invalido'
      ? resposta.corpo.erros.map((erro) => erro.campo)
      : resposta.tipo
  }

  test('o mock recusa link no comentário e no nome, com erro por campo', async () => {
    expect(await recusas({ comentario: 'veja https://exemplo.com' })).toEqual(['comentario'])
    expect(await recusas({ comentario: 'veja loja.com.br' })).toEqual(['comentario'])
    expect(await recusas({ nome: 'www.exemplo.com' })).toEqual(['nome'])
    expect(await recusas({ comentario: 'Gostei.Recomendo' })).toBe('ok')
  })

  test('o mock recusa o envio com menos de 3 s desde renderizadoEm (campo geral)', async () => {
    expect(await recusas({}, ABERTO_EM + 1000)).toEqual(['geral'])
  })

  test('o campo-isca preenchido responde 202 sem publicar e sem apontar erro', async () => {
    const resposta = await responderEnvioDeAvaliacao({
      ...pedido,
      slug: 'pneu-ressecado',
      corpo: { ...envioValido, website: 'http://robo.example', comentario: 'veja www.x.com' },
      agora: ABERTO_EM,
    })

    expect(resposta).toMatchObject({
      tipo: 'ok',
      corpo: { mensagem: expect.stringContaining('moderação') },
    })
  })

  test('a mensagem de confirmação diz que a avaliação passa por moderação antes de aparecer', async () => {
    const resposta = await responderEnvioDeAvaliacao({
      ...pedido,
      slug: 'pneu-ressecado',
      corpo: envioValido,
      agora: DEPOIS_DE_4S,
    })

    expect(resposta).toMatchObject({
      corpo: { mensagem: expect.stringMatching(/depois de passar pela moderação/) },
    })
  })

  test('o artigo pneu-ressecado tem resumo do texto e outro artigo não tem', async () => {
    const base = await lerBlogBase()
    const produtos: never[] = []

    expect(montarArtigoDoBlog(base, produtos, 'pneu-ressecado')!.resumoDoTexto).toMatch(/ressecado/)
    expect(montarArtigoDoBlog(base, produtos, 'rodizio-de-pneus')!.resumoDoTexto).toBeNull()
  })

  test('a home do blog traz o texto de apresentação com links para as categorias', async () => {
    const { introducaoHtml } = montarPaginaDoBlog(await lerBlogBase())

    expect(introducaoHtml.match(/<p>/g)).toHaveLength(2)
    expect(introducaoHtml).toContain('href="/c/pneus-para-carros"')
  })
})
