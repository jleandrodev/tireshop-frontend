import { describe, expect, expectTypeOf, test } from 'vitest'
import type { Imagem } from '#layers/shared'
import type { BlocoVideo, TipoDeBloco } from './bloco-de-texto'
import { umBloco } from './__fabricas__/politica'
import {
  oSegundoVideo,
  umBlocoDeVideo,
  umInstitucional,
  umVideo,
} from './__fabricas__/institucional'
import { abertura, estoqueEmColunas, linhas, videos, type Coluna } from './institucional'

// T-1101 · REQ-11-01, REQ-11-03, REQ-11-07: o Sobre nós organizado em abertura, linhas de duas
// colunas e estoque, por regra (nunca pela posição fixa ou pelo texto do título).

function resumo(coluna: Coluna): string {
  return coluna.tipo === 'texto' ? coluna.titulo : `video:${coluna.video.id}`
}

describe('BlocoDeTexto (video)', () => {
  test('ganha o tipo video, com id, provedor, titulo, canal (ou nada) e capa', () => {
    expectTypeOf<TipoDeBloco>().toEqualTypeOf<
      'paragrafo' | 'titulo' | 'lista' | 'passos' | 'aviso' | 'faq' | 'video' | 'imagem'
    >()
    expectTypeOf<BlocoVideo['video']['provedor']>().toEqualTypeOf<'youtube'>()
    expectTypeOf<BlocoVideo['video']['canal']>().toEqualTypeOf<string | null>()
    expectTypeOf<BlocoVideo['video']['capa']>().toEqualTypeOf<Imagem>()
    expect(umBlocoDeVideo(umVideo({ canal: null })).video).toMatchObject({
      id: 'NUM0AGJL3dU',
      provedor: 'youtube',
      canal: null,
    })
  })
})

describe('Institucional', () => {
  test('abertura() devolve o H1, os parágrafos da primeira seção e o vídeo NUM0AGJL3dU', () => {
    const inicio = abertura(umInstitucional())

    expect(inicio.titulo).toBe('Olá, somos a TireShop!')
    expect(inicio.blocos.map((bloco) => bloco.tipo)).toEqual(['paragrafo', 'paragrafo'])
    expect(inicio.video?.id).toBe('NUM0AGJL3dU')
  })

  test('abertura() sem seção de abertura não tem texto nem vídeo', () => {
    const semAbertura = umInstitucional({ secoes: umInstitucional().secoes.slice(1) })

    expect(abertura(semAbertura)).toEqual({
      titulo: 'Olá, somos a TireShop!',
      blocos: [],
      video: null,
    })
  })

  test('linhas() devolve (Missão, Visão) e (vídeo gn6iypnkRhA, lojas físicas)', () => {
    expect(linhas(umInstitucional()).map((linha) => linha.map(resumo))).toEqual([
      ['Missão da TireShop', 'Nossa visão'],
      ['video:gn6iypnkRhA', 'Conheça nossas lojas físicas'],
    ])
  })

  test('a coluna de texto leva os blocos da seção sem o vídeo', () => {
    const [, segunda] = linhas(umInstitucional())
    const lojas = segunda![1]!

    expect(lojas.tipo === 'texto' && lojas.blocos.map((bloco) => bloco.tipo)).toEqual([
      'paragrafo',
      'paragrafo',
      'lista',
    ])
  })

  test('a regra é geral: texto da seção e, logo depois, o vídeo dela; duas colunas por linha', () => {
    const institucional = umInstitucional({
      secoes: [
        { titulo: 'A', blocos: [umBlocoDeVideo(umVideo({ id: 'v1' })), umBloco.paragrafo('a')] },
        { titulo: 'B', blocos: [umBloco.paragrafo('b')] },
        { titulo: 'C', blocos: [umBloco.paragrafo('c'), umBlocoDeVideo(umVideo({ id: 'v2' }))] },
      ],
    })

    expect(linhas(institucional).map((linha) => linha.map(resumo))).toEqual([
      ['A', 'video:v1'],
      ['B', 'C'],
      ['video:v2'],
    ])
  })

  test('com número ímpar de colunas, a última linha tem uma coluna só', () => {
    const institucional = umInstitucional({
      secoes: [
        { titulo: 'A', blocos: [umBloco.paragrafo('a')] },
        { titulo: 'B', blocos: [umBloco.paragrafo('b')] },
        { titulo: 'C', blocos: [umBloco.paragrafo('c')] },
      ],
    })

    expect(linhas(institucional).map((linha) => linha.length)).toEqual([2, 1])
  })

  test('estoqueEmColunas() corta no primeiro titulo: dois parágrafos de um lado; o H3 e os dois seguintes do outro', () => {
    const [esquerda, direita] = estoqueEmColunas(umInstitucional())

    expect(esquerda!.map((bloco) => bloco.tipo)).toEqual(['paragrafo', 'paragrafo'])
    expect(direita!.map((bloco) => bloco.tipo)).toEqual(['titulo', 'paragrafo', 'paragrafo'])
    expect(direita![0]).toEqual(umBloco.titulo(3, 'Produto indisponível ou Sob Consulta'))
  })

  test('estoque sem bloco titulo devolve uma coluna só', () => {
    const base = umInstitucional()
    const institucional = umInstitucional({
      estoque: { ...base.estoque, blocos: [umBloco.paragrafo('a'), umBloco.paragrafo('b')] },
    })

    expect(estoqueEmColunas(institucional)).toHaveLength(1)
  })

  test('videos() devolve os dois vídeos, na ordem da página', () => {
    expect(videos(umInstitucional()).map((video) => video.id)).toEqual([
      umVideo().id,
      oSegundoVideo().id,
    ])
  })
})
