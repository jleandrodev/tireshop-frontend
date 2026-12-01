import { describe, expect, test } from 'vitest'
import { erroDeRede } from '#layers/shared'
import { criarConteudoRepositoryFalso } from './__falsos__/conteudo-repository-falso'
import { listarPoliticas } from './listar-politicas'
import { obterPolitica } from './obter-politica'

// T-1003 · REQ-10-01, REQ-10-10, REQ-10-11: os casos de uso das políticas, com a porta falsa.

describe('listarPoliticas', () => {
  test('devolve os 8 resumos, na ordem da porta', async () => {
    const repositorio = criarConteudoRepositoryFalso()

    const resultado = await listarPoliticas(repositorio)

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.map((item) => item.slug)).toEqual([
      'prazo-de-entrega',
      'formas-de-pagamento',
      'garantia',
      'trocas-e-devolucoes',
      'seguranca-e-privacidade',
      'privacidade',
      'como-comprar',
      'perguntas-frequentes',
    ])
    expect(repositorio.chamadas.politicas).toBe(1)
  })

  test('erro de rede da porta sai como Result de falha, com ErroDeRede', async () => {
    const repositorio = criarConteudoRepositoryFalso()
    repositorio.programarFalhaDasPoliticas(erroDeRede('tempo esgotado'))

    expect(await listarPoliticas(repositorio)).toMatchObject({
      ok: false,
      erro: { tipo: 'ErroDeRede' },
    })
  })
})

describe('obterPolitica', () => {
  test("obterPolitica('garantia') devolve a política pedida", async () => {
    const repositorio = criarConteudoRepositoryFalso()

    const resultado = await obterPolitica(repositorio, 'garantia')

    expect(resultado.ok && resultado.valor.titulo).toBe('Politica de Garantia')
    expect(repositorio.chamadas.politica).toEqual(['garantia'])
  })

  test('slug inexistente devolve PaginaNaoEncontrada, sem lançar', async () => {
    const resultado = await obterPolitica(criarConteudoRepositoryFalso(), 'politica-inexistente')

    expect(resultado).toEqual({
      ok: false,
      erro: { tipo: 'PaginaNaoEncontrada', slug: 'politica-inexistente' },
    })
  })

  test('slug com formato inválido (Garantia!) devolve PaginaNaoEncontrada, sem chamar a porta', async () => {
    const repositorio = criarConteudoRepositoryFalso()

    const resultado = await obterPolitica(repositorio, 'Garantia!')

    expect(resultado).toMatchObject({ ok: false, erro: { tipo: 'PaginaNaoEncontrada' } })
    expect(repositorio.chamadas.politica).toEqual([])
  })

  test('erro de rede da porta sai como Result de falha, com ErroDeRede', async () => {
    const repositorio = criarConteudoRepositoryFalso()
    repositorio.programarFalhaDaPolitica(erroDeRede('tempo esgotado'))

    expect(await obterPolitica(repositorio, 'garantia')).toMatchObject({
      ok: false,
      erro: { tipo: 'ErroDeRede' },
    })
  })

  test('a falha de listarPoliticas não impede obterPolitica (chamadas independentes)', async () => {
    const repositorio = criarConteudoRepositoryFalso()
    repositorio.programarFalhaDasPoliticas(erroDeRede('tempo esgotado'))

    const [lista, politica] = await Promise.all([
      listarPoliticas(repositorio),
      obterPolitica(repositorio, 'trocas-e-devolucoes'),
    ])

    expect(lista.ok).toBe(false)
    expect(politica.ok && politica.valor.rotuloMenu).toBe('Trocas e Devoluções')
  })
})
