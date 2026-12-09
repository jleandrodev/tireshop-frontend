import { describe, expect, test } from 'vitest'
import { HtmlSeguro, Imagem } from '#layers/shared'
import type { BlocoDeTexto } from '#layers/conteudo'
import { iniciaisDoAutor } from './autor'
import { dividirCorpoNaIntroducao, minutosDeLeitura, sumarioDe } from './texto-do-artigo'

// T-1604 · REQ-16-03
const titulo = (texto: string, nivel: 2 | 3 = 2): BlocoDeTexto => ({ tipo: 'titulo', nivel, texto })

function paragrafo(palavras: number): BlocoDeTexto {
  const html = HtmlSeguro.criar(`<strong>${'pneu '.repeat(palavras)}</strong>`)
  if (!html.ok) throw new Error('html recusado')
  return { tipo: 'paragrafo', html: html.valor }
}

describe('sumarioDe', () => {
  test('lista os títulos de nível 2, sem acento na âncora e com a posição no corpo', () => {
    const itens = sumarioDe([
      paragrafo(1),
      titulo('Pressão e calibragem?'),
      titulo('Detalhe', 3),
      titulo('Rodízio'),
    ])

    expect(itens).toEqual([
      { indice: 1, ancora: 'pressao-e-calibragem', texto: 'Pressão e calibragem?' },
      { indice: 3, ancora: 'rodizio', texto: 'Rodízio' },
    ])
  })

  test('âncoras repetidas ou vazias continuam únicas', () => {
    const itens = sumarioDe([titulo('Dica'), titulo('Dica'), titulo('dica 2'), titulo('???')])

    expect(itens.map((item) => item.ancora)).toEqual(['dica', 'dica-2', 'dica-2-2', 'secao'])
  })
})

// T-1803 · REQ-18-03
describe('dividirCorpoNaIntroducao', () => {
  test('a introdução são os blocos antes do primeiro H2; o resto começa nele', () => {
    const corpo = [paragrafo(1), paragrafo(2), titulo('Um'), paragrafo(3), titulo('Dois')]

    const { introducao, resto } = dividirCorpoNaIntroducao(corpo)

    expect(introducao).toEqual(corpo.slice(0, 2))
    expect(resto).toEqual(corpo.slice(2))
  })

  test('um H3 antes do primeiro H2 continua na introdução', () => {
    const corpo = [paragrafo(1), titulo('Detalhe', 3), titulo('Um')]

    expect(dividirCorpoNaIntroducao(corpo).introducao).toHaveLength(2)
  })

  test('corpo que começa no H2 tem introdução vazia', () => {
    const corpo = [titulo('Um'), paragrafo(1)]

    expect(dividirCorpoNaIntroducao(corpo)).toEqual({ introducao: [], resto: corpo })
  })

  test('sem nenhum H2, tudo é introdução', () => {
    const corpo = [paragrafo(1), titulo('Detalhe', 3)]

    expect(dividirCorpoNaIntroducao(corpo)).toEqual({ introducao: corpo, resto: [] })
  })

  test('as âncoras do resto são as mesmas do corpo inteiro', () => {
    const corpo = [paragrafo(1), titulo('Um'), paragrafo(1), titulo('Dois')]

    const { resto } = dividirCorpoNaIntroducao(corpo)

    expect(sumarioDe(resto).map((item) => item.ancora)).toEqual(
      sumarioDe(corpo).map((item) => item.ancora),
    )
  })
})

describe('minutosDeLeitura', () => {
  test('200 palavras por minuto, arredondado para cima, no mínimo 1', () => {
    expect(minutosDeLeitura([])).toBe(1)
    expect(minutosDeLeitura([paragrafo(200)])).toBe(1)
    expect(minutosDeLeitura([paragrafo(201)])).toBe(2)
  })

  test('conta o texto de todos os blocos que têm texto', () => {
    const html = HtmlSeguro.criar('<em>um dois</em>')
    if (!html.ok) throw new Error('html recusado')
    const corpo: BlocoDeTexto[] = [
      { tipo: 'lista', itens: Array.from({ length: 100 }, () => html.valor) },
      { tipo: 'faq', itens: [{ pergunta: 'três quatro', resposta: html.valor }] },
      { tipo: 'aviso', html: html.valor },
      titulo('cinco'),
    ]

    expect(minutosDeLeitura(corpo)).toBe(2)
  })
})

describe('minutosDeLeitura: passos, imagem e vídeo', () => {
  test('passos e legenda contam; imagem sem legenda e vídeo não somam', () => {
    const html = HtmlSeguro.criar('<em>um dois</em>')
    const imagem = Imagem.de({ src: '/img/a.webp', largura: 10, altura: 10, alt: 'a' })
    if (!html.ok || !imagem.ok) throw new Error('fábrica recusada')
    const passos: BlocoDeTexto = { tipo: 'passos', itens: Array(100).fill(html.valor) }
    const comLegenda: BlocoDeTexto = { tipo: 'imagem', imagem: imagem.valor, legenda: 'três' }
    const semLegenda: BlocoDeTexto = { tipo: 'imagem', imagem: imagem.valor, legenda: null }
    const video = { tipo: 'video' } as BlocoDeTexto

    expect(minutosDeLeitura([passos, semLegenda, video])).toBe(1)
    expect(minutosDeLeitura([passos, comLegenda])).toBe(2)
  })
})

describe('iniciaisDoAutor', () => {
  test('até duas letras', () => {
    expect(iniciaisDoAutor('  ana maria souza ')).toBe('AM')
    expect(iniciaisDoAutor('TireShop')).toBe('T')
  })
})
