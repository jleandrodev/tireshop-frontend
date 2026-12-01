import { erroDeRede } from '#layers/shared'
import { describe, expect, test } from 'vitest'
import { umHubDeLojas } from '../domain/__fabricas__/loja'
import { criarLojaRepositoryFalso } from './__falsos__/loja-repository-falso'
import { listarLojas } from './listar-lojas'
import { obterLoja } from './obter-loja'

// T-1205 · REQ-12-01, REQ-12-23 (docs/domain/lojas.md): os casos de uso, com a porta falsa.

describe('listarLojas', () => {
  test('devolve o hub com título, introdução, 5 lojas, texto de apoio e perguntas', async () => {
    const resultado = await listarLojas(criarLojaRepositoryFalso())

    if (!resultado.ok) throw new Error('esperava sucesso')
    const hub = resultado.valor
    expect(hub.titulo).toBe('Lojas físicas TireShop: pneus e serviços automotivos')
    expect(hub.intro).toMatch(/^A TireShop tem 5 lojas físicas/)
    expect(hub.lojas).toHaveLength(5)
    expect(hub.textoApoio).toBeDefined()
    expect(hub.faq).toHaveLength(8)
  })

  test('hub sem lojas é sucesso, com a lista vazia', async () => {
    const repositorio = criarLojaRepositoryFalso()
    repositorio.programarHub(umHubDeLojas({ lojas: [] }))

    const resultado = await listarLojas(repositorio)

    expect(resultado.ok && resultado.valor.lojas).toEqual([])
  })

  test('erro de rede da porta sai como Result de falha', async () => {
    const repositorio = criarLojaRepositoryFalso()
    repositorio.programarFalha('listar', erroDeRede('tempo esgotado'))

    await expect(listarLojas(repositorio)).resolves.toMatchObject({
      ok: false,
      erro: { tipo: 'ErroDeRede' },
    })
  })
})

describe('obterLoja', () => {
  test("obterLoja('curitiba') devolve a loja de Curitiba", async () => {
    const resultado = await obterLoja(criarLojaRepositoryFalso(), 'curitiba')

    expect(resultado.ok && resultado.valor.cidade).toBe('Curitiba')
  })

  test('slug inexistente (florianopolis) devolve LojaNaoEncontrada, sem lançar', async () => {
    const resultado = await obterLoja(criarLojaRepositoryFalso(), 'florianopolis')

    expect(resultado).toEqual({
      ok: false,
      erro: { tipo: 'LojaNaoEncontrada', slug: 'florianopolis' },
    })
  })

  test('slug com formato inválido devolve LojaNaoEncontrada, sem chamar a porta', async () => {
    const repositorio = criarLojaRepositoryFalso()

    for (const slug of ['', 'São Paulo', '../curitiba', 'Curitiba']) {
      const resultado = await obterLoja(repositorio, slug)
      expect(resultado).toMatchObject({ ok: false, erro: { tipo: 'LojaNaoEncontrada', slug } })
    }
    expect(repositorio.chamadas).toEqual([])
  })

  test('erro de rede da porta sai como Result de falha', async () => {
    const repositorio = criarLojaRepositoryFalso()
    repositorio.programarFalha('obter', erroDeRede('tempo esgotado'))

    const resultado = await obterLoja(repositorio, 'curitiba')

    expect(resultado).toMatchObject({ ok: false, erro: { tipo: 'ErroDeRede' } })
    expect(repositorio.chamadas).toEqual([{ metodo: 'obter', slug: 'curitiba' }])
  })
})
