import { Imagem } from '#layers/shared'
import { describe, expect, test } from 'vitest'
import {
  criarMarca,
  grupoInicial,
  ordenarGruposDeMarcas,
  type GrupoDeMarcas,
  type TipoDeGrupoDeMarcas,
} from './grupo-de-marcas'

// T-1202 · REQ-12-16 (docs/domain/lojas.md): a regra das guias de marcas. Joinville tem 8 marcas
// de pneus, 5 de freios e 6 de suspensão (`_base/lojas.json`); os grupos vazios de filtros e óleo
// entram aqui para provar que não viram guia.

function umLogo(nome: string): Imagem {
  const resultado = Imagem.de({
    src: `/img/marcas-lojas/${nome}.webp`,
    largura: 200,
    altura: 80,
    alt: nome,
  })
  if (!resultado.ok) throw new Error('logo de prova inválido')
  return resultado.valor
}

function umGrupo(grupo: TipoDeGrupoDeMarcas, rotulo: string, quantidade: number): GrupoDeMarcas {
  const marcas = Array.from({ length: quantidade }, (_, indice) => {
    const nome = `${grupo}-${indice + 1}`
    return { nome, logo: umLogo(nome) }
  })
  return { grupo, rotulo, marcas }
}

const JOINVILLE: GrupoDeMarcas[] = [
  umGrupo('suspensao', 'Suspensão', 6),
  umGrupo('oleo', 'Óleo de motor', 0),
  umGrupo('pneus', 'Pneus', 8),
  umGrupo('filtros', 'Filtros', 0),
  umGrupo('freios', 'Freios', 5),
]

describe('ordenarGruposDeMarcas', () => {
  test('ordena pneus, freios, suspensão, filtros, óleo e outras, mesmo vindo em outra ordem', () => {
    const grupos = [
      umGrupo('outras', 'Outras marcas', 1),
      umGrupo('oleo', 'Óleo de motor', 1),
      umGrupo('filtros', 'Filtros', 1),
      umGrupo('suspensao', 'Suspensão', 1),
      umGrupo('freios', 'Freios', 1),
      umGrupo('pneus', 'Pneus', 1),
    ]

    expect(ordenarGruposDeMarcas(grupos).map((grupo) => grupo.grupo)).toEqual([
      'pneus',
      'freios',
      'suspensao',
      'filtros',
      'oleo',
      'outras',
    ])
    expect(grupos[0]?.grupo).toBe('outras')
  })

  test('grupo sem marcas não é devolvido', () => {
    const grupos = ordenarGruposDeMarcas([umGrupo('pneus', 'Pneus', 2), umGrupo('oleo', 'Óleo', 0)])

    expect(grupos.map((grupo) => grupo.grupo)).toEqual(['pneus'])
  })

  test('com os dados de Joinville, devolve 3 grupos: Pneus (8), Freios (5) e Suspensão (6)', () => {
    const grupos = ordenarGruposDeMarcas(JOINVILLE)

    expect(grupos.map((grupo) => [grupo.rotulo, grupo.marcas.length])).toEqual([
      ['Pneus', 8],
      ['Freios', 5],
      ['Suspensão', 6],
    ])
  })

  test('o rótulo sai como veio ("Óleo de motor", "Outras marcas")', () => {
    const grupos = ordenarGruposDeMarcas([
      umGrupo('outras', 'Outras marcas', 1),
      umGrupo('oleo', 'Óleo de motor', 1),
    ])

    expect(grupos.map((grupo) => grupo.rotulo)).toEqual(['Óleo de motor', 'Outras marcas'])
  })
})

describe('grupoInicial', () => {
  test('é pneus', () => {
    expect(grupoInicial(JOINVILLE)).toBe('pneus')
  })

  test('sem o grupo de pneus (ou com ele vazio), é o primeiro da ordem', () => {
    expect(grupoInicial([umGrupo('outras', 'Outras', 2), umGrupo('filtros', 'Filtros', 1)])).toBe(
      'filtros',
    )
    expect(grupoInicial([umGrupo('pneus', 'Pneus', 0), umGrupo('oleo', 'Óleo', 1)])).toBe('oleo')
  })

  test('sem grupo nenhum, não há guia inicial', () => {
    expect(grupoInicial([])).toBeUndefined()
  })
})

describe('criarMarca', () => {
  test('marca sem logo é recusada na criação', () => {
    expect(criarMarca({ nome: 'Bosch', logo: null })).toMatchObject({
      ok: false,
      erro: { tipo: 'ValorDeLojaInvalido' },
    })
  })

  test('marca com logo é criada, imutável', () => {
    const resultado = criarMarca({ nome: 'Bosch', logo: umLogo('bosch') })

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.nome).toBe('Bosch')
    expect(Object.isFrozen(resultado.valor)).toBe(true)
  })
})
