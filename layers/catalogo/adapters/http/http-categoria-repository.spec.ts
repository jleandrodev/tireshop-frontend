import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { criarClienteHttpFalso, naoEncontrado, Slug } from '#layers/shared'
import { describe, expect, test } from 'vitest'
import { criarHttpCategoriaRepository } from './http-categoria-repository'
import { CategoriaSchema } from './categoria.schema'

// T-0310 · REQ-03-01, REQ-03-16 (docs/api/openapi.yaml, Categoria): o adaptador HTTP do
// contexto — o DTO nunca sai de adapters/, só a `Categoria` do domínio.

const raiz = join(import.meta.dirname, '..', '..', '..', '..')

function fixture(nome: string): unknown {
  return JSON.parse(readFileSync(join(raiz, 'mocks', 'fixtures', `${nome}.json`), 'utf8'))
}

function umSlug(valor: string): Slug {
  const resultado = Slug.de(valor)
  if (!resultado.ok) throw new Error('slug de prova inválido')
  return resultado.valor
}

describe('CategoriaSchema', () => {
  test.each([
    'categoria-pneus-para-carros',
    'categoria-carros-aro-17',
    'categoria-225-45-r17',
    'categoria-hankook',
  ])('%s.json valida no schema', (nome) => {
    expect(CategoriaSchema.safeParse(fixture(nome)).success).toBe(true)
  })

  test('aceita departamento: null e textoApoio: null', () => {
    const item = { ...(fixture('categoria-hankook') as Record<string, unknown>), textoApoio: null }

    expect(CategoriaSchema.safeParse(item).success).toBe(true)
  })
})

describe('criarHttpCategoriaRepository', () => {
  test('as quatro fixtures de categoria viram Categoria', async () => {
    for (const nome of [
      'categoria-pneus-para-carros',
      'categoria-carros-aro-17',
      'categoria-225-45-r17',
      'categoria-hankook',
    ]) {
      const dto = CategoriaSchema.parse(fixture(nome))
      const clienteHttp = criarClienteHttpFalso()
      clienteHttp.programarSucesso(`/categorias/${dto.slug}`, dto)
      const repositorio = criarHttpCategoriaRepository(clienteHttp)

      const resultado = await repositorio.obter(umSlug(dto.slug))

      expect(resultado.ok).toBe(true)
    }
  })

  test('T-0316: titulo e migalhas chegam à Categoria', async () => {
    const dto = CategoriaSchema.parse(fixture('categoria-pneus-para-carros'))
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso('/categorias/pneus-para-carros', dto)
    const repositorio = criarHttpCategoriaRepository(clienteHttp)

    const resultado = await repositorio.obter(umSlug('pneus-para-carros'))

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.titulo).toBe(dto.titulo)
    expect(resultado.valor.migalhas).toEqual(dto.migalhas)
  })

  test('T-0318: seo e faq chegam à Categoria', async () => {
    const dto = CategoriaSchema.parse(fixture('categoria-pneus-para-carros'))
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso('/categorias/pneus-para-carros', dto)
    const repositorio = criarHttpCategoriaRepository(clienteHttp)

    const resultado = await repositorio.obter(umSlug('pneus-para-carros'))

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.seo).toEqual(dto.seo)
    expect(resultado.valor.faq).toEqual(dto.faq)
  })

  test('departamento: null (categoria de marca) vira ausência, sem erro', async () => {
    const dto = CategoriaSchema.parse(fixture('categoria-hankook'))
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso('/categorias/hankook', dto)
    const repositorio = criarHttpCategoriaRepository(clienteHttp)

    const resultado = await repositorio.obter(umSlug('hankook'))

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.departamento).toBeUndefined()
  })

  test('textoApoio: null vira ausência, sem erro', async () => {
    const base = fixture('categoria-pneus-para-carros') as Record<string, unknown>
    const dto = CategoriaSchema.parse({ ...base, textoApoio: null })
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso('/categorias/pneus-para-carros', dto)
    const repositorio = criarHttpCategoriaRepository(clienteHttp)

    const resultado = await repositorio.obter(umSlug('pneus-para-carros'))

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.textoApoio).toBeUndefined()
  })

  test('o HTML do texto de apoio vira HtmlSeguro', async () => {
    const dto = CategoriaSchema.parse(fixture('categoria-pneus-para-carros'))
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso('/categorias/pneus-para-carros', dto)
    const repositorio = criarHttpCategoriaRepository(clienteHttp)

    const resultado = await repositorio.obter(umSlug('pneus-para-carros'))

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.textoApoio?.html.html).toContain('<h2>')
  })

  test('tag fora da lista branca no texto de apoio omite só o texto', async () => {
    const base = fixture('categoria-pneus-para-carros') as {
      textoApoio: { titulo: string | null; html: string }
    }
    const dto = CategoriaSchema.parse({
      ...base,
      textoApoio: { ...base.textoApoio, html: '<script>alert(1)</script>' },
    })
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso('/categorias/pneus-para-carros', dto)
    const repositorio = criarHttpCategoriaRepository(clienteHttp)

    const resultado = await repositorio.obter(umSlug('pneus-para-carros'))

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.textoApoio).toBeUndefined()
  })

  test('404 vira CategoriaNaoEncontrada', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarFalha('/categorias/nao-existe', naoEncontrado('Categoria não encontrada'))
    const repositorio = criarHttpCategoriaRepository(clienteHttp)

    const resultado = await repositorio.obter(umSlug('nao-existe'))

    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro).toEqual({ tipo: 'CategoriaNaoEncontrada', slug: 'nao-existe' })
  })
})
