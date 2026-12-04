import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { HtmlSeguro } from '#layers/shared'
import { paraPolitica, paraResumosDePoliticas } from './politica.mapper'
import { ListaDePoliticasSchema, PoliticaSchema } from './politica.schema'

// T-1005 · REQ-10-05, REQ-10-13 (ADR 0004): os exemplos do contrato viram o modelo do domínio; o
// HTML só passa pela lista branca.

const raiz = join(import.meta.dirname, '..', '..', '..', '..')

type PoliticaBruta = Record<string, unknown> & {
  blocos: Array<Record<string, unknown>>
  contatoHtml: string | null
}

function ler<T>(nome: string): T {
  return JSON.parse(readFileSync(join(raiz, 'mocks', 'fixtures', nome), 'utf8')) as T
}

function trocas(): PoliticaBruta {
  return ler<PoliticaBruta>('politica-trocas-e-devolucoes.json')
}

function mapear(dado: unknown) {
  const validado = PoliticaSchema.safeParse(dado)
  if (!validado.success) throw new Error('schema: ' + JSON.stringify(validado.error.issues))
  return paraPolitica(validado.data)
}

function mapearComSucesso(dado: unknown) {
  const resultado = mapear(dado)
  if (!resultado.ok) throw new Error('esperava sucesso: ' + JSON.stringify(resultado.erro))
  return resultado.valor
}

function primeiroCaminho(dado: unknown): string {
  const validado = PoliticaSchema.safeParse(dado)
  if (validado.success) throw new Error('esperava recusa do schema')
  return validado.error.issues[0]!.path.join('.')
}

describe('ListaDePoliticasSchema', () => {
  test('politicas.json valida e vira 8 resumos', () => {
    const lista = ListaDePoliticasSchema.parse(ler('politicas.json'))

    const resumos = paraResumosDePoliticas(lista)

    expect(resumos).toHaveLength(8)
    expect(resumos[0]).toEqual({
      slug: 'prazo-de-entrega',
      rotuloMenu: 'Prazo de Entrega',
      icone: 'truck',
    })
  })
})

describe('PoliticaSchema e paraPolitica', () => {
  // T-1603 · REQ-16-03
  test('o bloco imagem vira Imagem com legenda; dimensão inválida é recusada', () => {
    const bloco = {
      tipo: 'imagem',
      imagem: { src: '/img/x.webp', largura: 800, altura: 450, alt: 'Pneu' },
      legenda: null,
    }

    const [mapeado] = mapearComSucesso({ ...trocas(), blocos: [bloco] }).blocos

    expect(mapeado).toMatchObject({ tipo: 'imagem', legenda: null, imagem: { largura: 800 } })
    expect(
      PoliticaSchema.safeParse({
        ...trocas(),
        blocos: [{ ...bloco, imagem: { ...bloco.imagem, largura: 0 } }],
      }).success,
    ).toBe(false)
  })

  test('trocas-e-devolucoes vira 9 blocos: 3 parágrafos, 2 avisos, 3 títulos H2 e 4 passos', () => {
    const politica = mapearComSucesso(trocas())

    expect(politica.titulo).toBe('Política de trocas e devoluções TireShop: Saiba como funciona')
    expect(politica.blocos).toHaveLength(9)
    const contar = (tipo: string) => politica.blocos.filter((bloco) => bloco.tipo === tipo).length
    expect(contar('paragrafo')).toBe(3)
    expect(contar('aviso')).toBe(2)
    expect(politica.blocos.filter((b) => b.tipo === 'titulo' && b.nivel === 2)).toHaveLength(3)
    const passos = politica.blocos.find((bloco) => bloco.tipo === 'passos')
    expect(passos?.tipo === 'passos' && passos.itens).toHaveLength(4)
    expect(politica.atualizadoEm).toBe('2026-11-04')
  })

  test('perguntas-frequentes vira um bloco faq de 17 perguntas', () => {
    const politica = mapearComSucesso(ler('politica-perguntas-frequentes.json'))

    expect(politica.blocos).toHaveLength(1)
    const [faq] = politica.blocos
    expect(faq?.tipo).toBe('faq')
    expect(faq?.tipo === 'faq' && faq.itens).toHaveLength(17)
  })

  test('contatoHtml: null vira ausência de contato, sem erro', () => {
    expect(mapearComSucesso({ ...trocas(), contatoHtml: null }).contato).toBeNull()
  })

  test('o HTML de parágrafo, aviso, item de lista, passo, resposta e contato vira HtmlSeguro', () => {
    const dado = trocas()
    dado.blocos.push(
      { tipo: 'lista', itens: ['<strong>a</strong>'] },
      { tipo: 'faq', itens: [{ pergunta: 'P?', respostaHtml: '<p>R</p>' }] },
    )

    const politica = mapearComSucesso(dado)

    const htmls = politica.blocos.flatMap((bloco) => {
      switch (bloco.tipo) {
        case 'paragrafo':
        case 'aviso':
          return [bloco.html]
        case 'lista':
        case 'passos':
          return bloco.itens
        case 'faq':
          return bloco.itens.map((item) => item.resposta)
        default:
          return []
      }
    })
    expect(htmls.length).toBe(3 + 2 + 4 + 1 + 1)
    for (const html of [...htmls, politica.contato]) expect(html).toBeInstanceOf(HtmlSeguro)
    expect(politica.blocos[0]?.tipo === 'paragrafo' && politica.blocos[0].html.html).toContain(
      '<strong>número do Pedido</strong>',
    )
  })

  test.each([
    [
      'parágrafo',
      (d: PoliticaBruta) => (d.blocos[0]!.html = '<script>x</script>'),
      'blocos.0.html',
    ],
    ['aviso', (d: PoliticaBruta) => (d.blocos[1]!.html = '<script>x</script>'), 'blocos.1.html'],
    [
      'passo',
      (d: PoliticaBruta) => ((d.blocos[4]!.itens as string[])[2] = '<script>x</script>'),
      'blocos.4.itens.2',
    ],
    [
      'item de lista',
      (d: PoliticaBruta) => d.blocos.push({ tipo: 'lista', itens: ['<script>x</script>'] }),
      'blocos.9.itens.0',
    ],
    [
      'resposta',
      (d: PoliticaBruta) =>
        d.blocos.push({
          tipo: 'faq',
          itens: [{ pergunta: 'P?', respostaHtml: '<script>x</script>' }],
        }),
      'blocos.9.itens.0.respostaHtml',
    ],
    ['contato', (d: PoliticaBruta) => (d.contatoHtml = '<script>x</script>'), 'contatoHtml'],
  ])('um <script> no %s é recusado, com o caminho', (_nome, estragar, caminho) => {
    const dado = trocas()
    estragar(dado)

    expect(mapear(dado)).toMatchObject({
      ok: false,
      erro: {
        tipo: 'ErroDeContrato',
        endpoint: 'GET /politicas/trocas-e-devolucoes',
        caminho,
      },
    })
  })

  test('bloco com tipo desconhecido é recusado pelo schema, com o caminho do bloco', () => {
    const dado = trocas()
    dado.blocos[2] = { tipo: 'tabela', linhas: [] }

    expect(primeiroCaminho(dado)).toMatch(/^blocos\.2(\.tipo)?$/)
  })

  test('titulo com nível fora de 2 ou 3 é recusado pelo schema', () => {
    const dado = trocas()
    dado.blocos[3] = { tipo: 'titulo', nivel: 4, texto: 'X' }

    expect(primeiroCaminho(dado)).toBe('blocos.3.nivel')
  })

  test('falta de titulo é recusada; campo a mais é ignorado', () => {
    const { titulo: _titulo, ...semTitulo } = trocas()

    expect(primeiroCaminho(semTitulo)).toBe('titulo')
    expect(mapearComSucesso({ ...trocas(), campoNovo: 1 }).titulo).toBe(
      'Política de trocas e devoluções TireShop: Saiba como funciona',
    )
  })

  test('as 8 políticas de _base/politicas.json passam pelo schema e pelo mapper', () => {
    const politicas = ler<unknown[]>('_base/politicas.json')

    expect(politicas).toHaveLength(8)
    for (const dado of politicas) {
      const resultado = mapear(dado)
      expect(resultado.ok, JSON.stringify(!resultado.ok && resultado.erro)).toBe(true)
    }
  })
})
