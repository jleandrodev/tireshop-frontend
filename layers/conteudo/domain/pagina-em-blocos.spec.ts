import { describe, expect, test } from 'vitest'
import { umaPaginaEmBlocos } from './__fabricas__/pagina-em-blocos'
import {
  blocosParaExibir,
  categoriasDasVitrines,
  perguntasDaPagina,
  temBloco,
  type BlocoDaPagina,
} from './pagina-em-blocos'

// T-2101 · REQ-21-01, REQ-21-03: a ordem dos blocos, o H1 único e o que a página precisa buscar.

const tipos = (blocos: readonly BlocoDaPagina[]) => blocos.map((bloco) => bloco.tipo)

describe('blocosParaExibir', () => {
  test('mantém a ordem recebida quando há uma abertura', () => {
    const pagina = umaPaginaEmBlocos()

    expect(tipos(blocosParaExibir(pagina))).toEqual(tipos(pagina.blocos))
  })

  test('só a primeira abertura fica (um H1 por página)', () => {
    const pagina = umaPaginaEmBlocos({
      blocos: [
        { tipo: 'abertura', blocos: [], video: null },
        { tipo: 'busca' },
        { tipo: 'abertura', blocos: [], video: null },
      ],
    })

    expect(tipos(blocosParaExibir(pagina))).toEqual(['abertura', 'busca'])
  })

  test('sem abertura, uma vazia entra depois dos banners do começo', () => {
    const base = umaPaginaEmBlocos()
    const banner = base.blocos[0]!
    const pagina = umaPaginaEmBlocos({ blocos: [banner, { tipo: 'busca' }, banner] })

    expect(tipos(blocosParaExibir(pagina))).toEqual(['banner', 'abertura', 'busca', 'banner'])
  })

  test('sem abertura e sem outros blocos, a abertura vem por último (página só de banners)', () => {
    const banner = umaPaginaEmBlocos().blocos[0]!

    expect(tipos(blocosParaExibir(umaPaginaEmBlocos({ blocos: [banner] })))).toEqual([
      'banner',
      'abertura',
    ])
    expect(tipos(blocosParaExibir(umaPaginaEmBlocos({ blocos: [] })))).toEqual(['abertura'])
  })
})

describe('o que a página busca', () => {
  test('temBloco diz se algum bloco é do tipo', () => {
    const pagina = umaPaginaEmBlocos({ blocos: [{ tipo: 'lojas' }] })

    expect(temBloco(pagina, 'lojas')).toBe(true)
    expect(temBloco(pagina, 'avaliacoes')).toBe(false)
  })

  test('categoriasDasVitrines lista cada categoria uma vez, na ordem', () => {
    const vitrine = (categoria: string): BlocoDaPagina => ({
      tipo: 'vitrine',
      titulo: categoria,
      texto: null,
      categoria,
      link: null,
    })
    const pagina = umaPaginaEmBlocos({
      blocos: [
        vitrine('carros-aro-17'),
        { tipo: 'busca' },
        vitrine('suv'),
        vitrine('carros-aro-17'),
      ],
    })

    expect(categoriasDasVitrines(pagina)).toEqual(['carros-aro-17', 'suv'])
  })

  test('perguntasDaPagina junta as perguntas de todos os blocos de perguntas', () => {
    const pagina = umaPaginaEmBlocos()
    const perguntas = pagina.blocos.find((bloco) => bloco.tipo === 'perguntas')!
    const dobrada = umaPaginaEmBlocos({ blocos: [perguntas, { tipo: 'busca' }, perguntas] })

    expect(perguntasDaPagina(dobrada)).toHaveLength(4)
    expect(perguntasDaPagina(umaPaginaEmBlocos({ blocos: [] }))).toEqual([])
  })
})
