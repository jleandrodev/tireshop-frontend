import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { criarClienteHttp, Slug } from '#layers/shared'
import { criarHttpAvaliacoesDoArtigoGateway } from './http-avaliacoes-do-artigo-gateway'
import { criarHttpBlogRepository } from './http-blog-repository'

// T-1610 · REQ-16-01, REQ-16-05 (ADR 0004): os exemplos do contrato viram o domínio; os status da
// API viram resultados.
const exemplos = join(import.meta.dirname, '..', '..', '..', '..', 'docs', 'api', 'examples')

type Bruto = Record<string, unknown>
const ler = (nome: string) =>
  JSON.parse(readFileSync(join(exemplos, `${nome}.json`), 'utf8')) as Bruto

function cliente(corpo: unknown, status = 200) {
  const pedidos: { url: string; metodo: string; corpo: unknown }[] = []
  const http = criarClienteHttp({
    apiBase: 'https://api.teste',
    fetch: ((url: string, init: RequestInit) => {
      pedidos.push({
        url,
        metodo: init.method!,
        corpo: init.body ? JSON.parse(init.body as string) : undefined,
      })
      return Promise.resolve(new Response(JSON.stringify(corpo), { status }))
    }) as typeof fetch,
  })
  return { http, pedidos }
}

function slug(valor: string): Slug {
  const criado = Slug.de(valor)
  if (!criado.ok) throw new Error(valor)
  return criado.valor
}

describe('HttpBlogRepository', () => {
  test.each([
    ['pagina', 'blog'],
    ['categorias', 'blog-categorias'],
    ['autores', 'blog-autores'],
    ['sitemap', 'blog-sitemap'],
  ] as const)('%s mapeia o exemplo %s', async (metodo, exemplo) => {
    const resultado = await criarHttpBlogRepository(cliente(ler(exemplo)).http)[metodo]()

    expect(resultado.ok).toBe(true)
  })

  test('artigos manda o filtro e o tamanho da página', async () => {
    const { http, pedidos } = cliente(ler('blog-artigos'))

    const resultado = await criarHttpBlogRepository(http).artigos({ pagina: 2, categoria: 'pneus' })

    expect(resultado.ok).toBe(true)
    expect(pedidos[0]!.url).toBe(
      'https://api.teste/blog/artigos?categoria=pneus&pagina=2&porPagina=9',
    )
  })

  // T-2002 · REQ-20-02
  test('artigos manda a busca; o exemplo da busca vira o domínio', async () => {
    const { http, pedidos } = cliente(ler('blog-artigos-busca'))

    const resultado = await criarHttpBlogRepository(http).artigos({
      pagina: 1,
      busca: 'calibragem',
    })

    if (!resultado.ok) throw new Error(JSON.stringify(resultado.erro))
    expect(pedidos[0]!.url).toBe(
      'https://api.teste/blog/artigos?busca=calibragem&pagina=1&porPagina=9',
    )
    expect(resultado.valor.itens.length).toBeGreaterThan(0)
  })

  // T-2003 · REQ-20-03
  test('o total da categoria chega quando vem e fica de fora quando falta', async () => {
    const comTotal = await criarHttpBlogRepository(
      cliente(ler('blog-categorias')).http,
    ).categorias()
    const semTotal = await criarHttpBlogRepository(
      cliente({ itens: [{ slug: 'pneus', nome: 'Pneus' }] }).http,
    ).categorias()
    const negativo = await criarHttpBlogRepository(
      cliente({ itens: [{ slug: 'pneus', nome: 'Pneus', total: -1 }] }).http,
    ).categorias()

    if (!comTotal.ok || !semTotal.ok) throw new Error('categorias')
    expect(comTotal.valor.find((c) => c.slug === 'pneus')!.total).toBeGreaterThan(0)
    expect(semTotal.valor).toEqual([{ slug: 'pneus', nome: 'Pneus' }])
    expect(negativo).toMatchObject({ ok: false, erro: { tipo: 'ErroDeContrato' } })
  })

  test('o artigo chega com corpo, produtos e relacionados no domínio', async () => {
    const resultado = await criarHttpBlogRepository(cliente(ler('blog-artigo')).http).artigo(
      slug('pneu-ressecado'),
    )

    if (!resultado.ok) throw new Error(JSON.stringify(resultado.erro))
    expect(resultado.valor.corpo.length).toBeGreaterThan(10)
    expect(resultado.valor.produtosRelacionados[0]!.preco?.aVista.valor.centavos).toBeGreaterThan(0)
    expect(resultado.valor.relacionados).toHaveLength(3)
    expect(resultado.valor.autor.totalDeArtigos).toBeGreaterThan(0)
  })

  // T-1801 · REQ-18-01
  test('o resumo do texto chega como texto, e sumido ou em branco vira null', async () => {
    const mapear = async (resumoDoTexto: unknown) => {
      const corpo = { ...ler('blog-artigo'), resumoDoTexto }
      const resultado = await criarHttpBlogRepository(cliente(corpo).http).artigo(slug('x'))
      return resultado.ok ? resultado.valor.resumoDoTexto : resultado
    }

    expect(await mapear('Primeira frase. Segunda frase.')).toBe('Primeira frase. Segunda frase.')
    expect(await mapear('   ')).toBeNull()
    expect(await mapear(null)).toBeNull()
    expect(await mapear(undefined)).toMatchObject({ ok: false, erro: { tipo: 'ErroDeContrato' } })
  })

  test('o exemplo do artigo tem resumo de 2 a 3 frases, e o corpo não repete o resumo', async () => {
    const resultado = await criarHttpBlogRepository(cliente(ler('blog-artigo')).http).artigo(
      slug('pneu-ressecado'),
    )

    if (!resultado.ok) throw new Error(JSON.stringify(resultado.erro))
    const frases = resultado.valor.resumoDoTexto!.split(/(?<=[.!?])\s+/)
    expect(frases.length).toBeGreaterThanOrEqual(2)
    expect(frases.length).toBeLessThanOrEqual(3)
    expect(resultado.valor.corpo[0]).toMatchObject({ tipo: 'titulo', nivel: 2 })
  })

  test.each([
    ['blocos', [{ tipo: 'paragrafo', html: '<script>x</script>' }], 'blocos.0.html'],
    ['blocos', [{ tipo: 'desconhecido' }], 'blocos.0'],
    ['produtosRelacionados', [{}], 'produtosRelacionados.0'],
  ])('%s fora do contrato é ErroDeContrato com o caminho', async (campo, valor, caminho) => {
    const corpo = { ...ler('blog-artigo'), [campo]: valor }

    const resultado = await criarHttpBlogRepository(cliente(corpo).http).artigo(slug('x'))

    expect(resultado).toMatchObject({ ok: false, erro: { tipo: 'ErroDeContrato' } })
    expect(JSON.stringify(resultado)).toContain(caminho)
  })

  test.each([
    ['categoria', 'blog-categoria'],
    ['autor', 'blog-autor'],
  ] as const)('%s: mapeia o exemplo e repassa o 404', async (metodo, exemplo) => {
    const achou = await criarHttpBlogRepository(cliente(ler(exemplo)).http)[metodo](slug('x'))
    const faltou = await criarHttpBlogRepository(cliente({ title: 'Não há' }, 404).http)[metodo](
      slug('x'),
    )

    expect(achou.ok).toBe(true)
    expect(faltou).toMatchObject({ ok: false, erro: { tipo: 'NaoEncontrado' } })
  })

  test('404 numa lista é resposta fora do contrato; 500 é falha de rede', async () => {
    const lista = await criarHttpBlogRepository(cliente({}, 404).http).categorias()
    const rede = await criarHttpBlogRepository(cliente({}, 500).http).artigo(slug('x'))

    expect(lista).toMatchObject({ ok: false, erro: { tipo: 'ErroDeContrato' } })
    expect(rede).toMatchObject({ ok: false, erro: { tipo: 'ErroDeRede' } })
  })
})

describe('HttpAvaliacoesDoArtigoGateway', () => {
  const envio = {
    nome: 'Marina',
    email: 'marina@exemplo.com',
    nota: 5,
    comentario: null,
    website: '' as const,
    renderizadoEm: '2026-12-08T14:30:00.000Z',
  }

  test('lista a página pedida', async () => {
    const { http, pedidos } = cliente(ler('blog-avaliacoes'))

    const resultado = await criarHttpAvaliacoesDoArtigoGateway(http).listar(slug('x'), 2)

    expect(resultado.ok).toBe(true)
    expect(pedidos[0]!.url).toBe('https://api.teste/blog/artigos/x/avaliacoes?pagina=2')
  })

  test('o 202 volta com a mensagem do servidor e o corpo vai como o contrato pede', async () => {
    const { http, pedidos } = cliente(ler('blog-avaliacao'), 202)

    const resultado = await criarHttpAvaliacoesDoArtigoGateway(http).enviar(slug('x'), envio)

    expect(resultado).toMatchObject({ ok: true })
    expect(pedidos[0]).toMatchObject({ metodo: 'POST', corpo: envio })
  })

  test.each([
    [422, 'ErroDeValidacao'],
    [404, 'NaoEncontrado'],
    [429, 'ErroDeRede'],
    [401, 'ErroDeContrato'],
  ])('o %i do envio vira %s', async (status, tipo) => {
    const { http } = cliente({ title: 'x', erros: [] }, status)

    const resultado = await criarHttpAvaliacoesDoArtigoGateway(http).enviar(slug('x'), envio)

    expect(resultado).toMatchObject({ ok: false, erro: { tipo } })
  })

  test('na lista, 422 e 401 são resposta fora do contrato', async () => {
    for (const status of [422, 401]) {
      const resultado = await criarHttpAvaliacoesDoArtigoGateway(cliente({}, status).http).listar(
        slug('x'),
        1,
      )
      expect(resultado).toMatchObject({ ok: false, erro: { tipo: 'ErroDeContrato' } })
    }
  })
})
