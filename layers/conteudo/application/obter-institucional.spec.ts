import { describe, expect, test } from 'vitest'
import { erroDeContrato, erroDeRede } from '#layers/shared'
import { criarConteudoRepositoryFalso } from './__falsos__/conteudo-repository-falso'
import { obterInstitucional } from './obter-institucional'

// T-1102 · REQ-11-12: o caso de uso do Sobre nós, com a porta falsa.

describe('obterInstitucional', () => {
  test('devolve o Institucional da porta', async () => {
    const repositorio = criarConteudoRepositoryFalso()

    const resultado = await obterInstitucional(repositorio)

    expect(resultado.ok && resultado.valor.titulo).toBe('Olá, somos a TireShop!')
    expect(repositorio.chamadas.institucional).toBe(1)
  })

  test('erro de rede da porta sai como Result de falha, sem lançar', async () => {
    const repositorio = criarConteudoRepositoryFalso()
    repositorio.programarFalhaDoInstitucional(erroDeRede('tempo esgotado'))

    expect(await obterInstitucional(repositorio)).toMatchObject({
      ok: false,
      erro: { tipo: 'ErroDeRede' },
    })
  })

  test('erro de contrato da porta sai como ErroDeContrato, com o caminho do campo', async () => {
    const repositorio = criarConteudoRepositoryFalso()
    repositorio.programarFalhaDoInstitucional(
      erroDeContrato('GET /institucional', 'fatos', 'obrigatório'),
    )

    expect(await obterInstitucional(repositorio)).toMatchObject({
      ok: false,
      erro: { tipo: 'ErroDeContrato', caminho: 'fatos' },
    })
  })
})
