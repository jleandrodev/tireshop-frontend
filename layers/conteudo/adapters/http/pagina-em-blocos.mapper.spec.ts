import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { criarClienteHttpFalso, erroDeRede, naoEncontrado, Slug } from '#layers/shared'
import { criarHttpConteudoRepository } from './http-conteudo-repository'
import { paraPaginaEmBlocos } from './pagina-em-blocos.mapper'
import { PaginaEmBlocosSchema } from './pagina-em-blocos.schema'

// T-2102 · REQ-21-02, REQ-21-04 e T-2103 · REQ-21-05 (ADR 0004): `GET /paginas/{slug}`. A fixture
// `pagina-modelo.json` traz os 12 tipos de bloco; bloco de tipo desconhecido ou fora do formato
// some sem derrubar a página.

const raiz = join(import.meta.dirname, '..', '..', '..', '..')

type Bruto = Record<string, unknown> & { blocos: Array<Record<string, unknown>> }

function modelo(): Bruto {
  return JSON.parse(
    readFileSync(join(raiz, 'mocks', 'fixtures', 'pagina-modelo.json'), 'utf8'),
  ) as Bruto
}

function mapear(dado: unknown) {
  const validado = PaginaEmBlocosSchema.safeParse(dado)
  if (!validado.success) throw new Error('schema: ' + JSON.stringify(validado.error.issues))
  return paraPaginaEmBlocos(validado.data)
}

function slug(valor: string): Slug {
  const resultado = Slug.de(valor)
  if (!resultado.ok) throw new Error(valor)
  return resultado.valor
}

describe('paraPaginaEmBlocos', () => {
  test('a fixture vira a página com os 12 tipos de bloco, na ordem', () => {
    const pagina = mapear(modelo())

    expect(pagina.slug).toBe('modelo')
    expect(pagina.indexavel).toBe(false)
    expect(pagina.titulo).toBe('Pneus aro 17 para o seu carro, com entrega em todo o Brasil')
    expect(pagina.blocos.map((bloco) => bloco.tipo)).toEqual([
      'banner',
      'abertura',
      'busca',
      'vitrine',
      'beneficios',
      'texto',
      'marcas',
      'lojas',
      'avaliacoes',
      'textoDeApoio',
      'perguntas',
      'contato',
    ])
  })

  test('o HTML vira HtmlSeguro e a vitrine leva a categoria', () => {
    const pagina = mapear(modelo())
    const vitrine = pagina.blocos.find((bloco) => bloco.tipo === 'vitrine')
    const perguntas = pagina.blocos.find((bloco) => bloco.tipo === 'perguntas')

    expect(vitrine).toMatchObject({ categoria: 'carros-aro-17' })
    expect(perguntas?.tipo === 'perguntas' && perguntas.itens[0]!.resposta.html).toContain('<p>')
  })

  test('bloco de tipo desconhecido é ignorado; o resto da página continua', () => {
    const dado = modelo()
    dado.blocos.splice(1, 0, { tipo: 'carrosselDeVideos', videos: [] })

    const pagina = mapear(dado)

    expect(pagina.blocos).toHaveLength(12)
    expect(pagina.blocos.map((bloco) => bloco.tipo)).not.toContain('carrosselDeVideos')
  })

  test('bloco conhecido fora do formato ou com HTML proibido também é ignorado', () => {
    const dado = modelo()
    dado.blocos.push({ tipo: 'vitrine', titulo: 'Sem categoria' })
    dado.blocos.push({ tipo: 'contato', titulo: 'x', html: '<script>alert(1)</script>' })

    expect(mapear(dado).blocos).toHaveLength(12)
  })

  test('sem título, SEO ou indexavel, a página inteira está fora do contrato', () => {
    for (const campo of ['titulo', 'seo', 'indexavel', 'blocos']) {
      const dado = modelo()
      delete dado[campo]
      expect(PaginaEmBlocosSchema.safeParse(dado).success, campo).toBe(false)
    }
  })
})

describe('criarHttpConteudoRepository.pagina', () => {
  test('chama GET /paginas/modelo e devolve a página', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso('/paginas/modelo', modelo())

    const resultado = await criarHttpConteudoRepository(clienteHttp).pagina(slug('modelo'))

    expect(resultado.ok && resultado.valor.blocos).toHaveLength(12)
    expect(clienteHttp.chamadas[0]).toMatchObject({ metodo: 'GET', caminho: '/paginas/modelo' })
  })

  test('404 vira PaginaNaoEncontrada; 500 vira ErroDeRede', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarFalha('/paginas/nao-existe', naoEncontrado('Não encontrado'))
    clienteHttp.programarFalha('/paginas/modelo', erroDeRede('a API respondeu 500'))
    const repositorio = criarHttpConteudoRepository(clienteHttp)

    expect(await repositorio.pagina(slug('nao-existe'))).toEqual({
      ok: false,
      erro: { tipo: 'PaginaNaoEncontrada', slug: 'nao-existe' },
    })
    expect(await repositorio.pagina(slug('modelo'))).toMatchObject({
      ok: false,
      erro: { tipo: 'ErroDeRede' },
    })
  })

  test('título vazio é ErroDeContrato', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso('/paginas/modelo', { ...modelo(), titulo: '' })

    expect(await criarHttpConteudoRepository(clienteHttp).pagina(slug('modelo'))).toMatchObject({
      ok: false,
      erro: { tipo: 'ErroDeContrato' },
    })
  })
})
