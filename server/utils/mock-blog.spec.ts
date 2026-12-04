import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { responderArtigoDoBlog } from '../api/mock/blog/artigos/[slug].get'
import { responderEnvioDeAvaliacao } from '../api/mock/blog/artigos/[slug]/avaliacoes.post'
import {
  lerBlogBase,
  montarArtigosDoBlog,
  montarAvaliacoesDoArtigo,
  montarPaginaDoBlog,
  montarSitemapDoBlog,
} from './mock-blog'

// T-1611, T-1612 · REQ-16-01, REQ-16-05
const pedido = { query: {}, instancia: '/api/mock/blog' }

describe('o blog do mock', () => {
  test('tem artigos reais nas 6 categorias, com capa local e slug que não é reservado', async () => {
    const base = await lerBlogBase()

    expect(base.artigos.length).toBeGreaterThanOrEqual(8)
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

    expect(pneus).toMatchObject({ pagina: 2, porPagina: 2, total: 3, totalPaginas: 2 })
    expect(datas).toEqual([...datas].sort().reverse())
    expect(montarArtigosDoBlog(base, { autor: 'ninguem' })).toMatchObject({ total: 0 })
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
    expect(montarPaginaDoBlog(base).maisLidos).toHaveLength(3)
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
        corpo: { nome: 'Marina', email: 'marina@exemplo.com.br', nota: 4, comentario: 'Bom.' },
      }),
    ).toMatchObject({ tipo: 'ok' })
    expect(JSON.stringify(await lerBlogBase())).toBe(antes)
  })
})
