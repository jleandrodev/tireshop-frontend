import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  criarClienteHttpFalso,
  erroDeRede,
  erroDeValidacao,
  naoEncontrado,
  Slug,
} from '#layers/shared'
import { describe, expect, test } from 'vitest'
import { criarHttpLojaRepository } from './http-loja-repository'

// T-1210 · REQ-12-23, REQ-12-25: o repositório HTTP, com o `ClienteHttpFalso` (que valida a
// resposta no schema, como o cliente de verdade).

const raiz = join(import.meta.dirname, '..', '..', '..', '..')

function fixture(nome: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(raiz, 'mocks', 'fixtures', `${nome}.json`), 'utf8'))
}

function slug(valor: string): Slug {
  const resultado = Slug.de(valor)
  if (!resultado.ok) throw new Error('slug de prova inválido')
  return resultado.valor
}

describe('HttpLojaRepository', () => {
  test('listar() chama GET /lojas e devolve o HubDeLojas', async () => {
    const cliente = criarClienteHttpFalso()
    cliente.programarSucesso('/lojas', fixture('lojas'))

    const resultado = await criarHttpLojaRepository(cliente).listar()

    expect(cliente.chamadas).toEqual([
      { metodo: 'GET', caminho: '/lojas', corpo: undefined, consulta: undefined },
    ])
    expect(resultado.ok && resultado.valor.lojas).toHaveLength(5)
  })

  test("obter('curitiba') chama GET /lojas/curitiba e devolve a Loja", async () => {
    const cliente = criarClienteHttpFalso()
    cliente.programarSucesso('/lojas/curitiba', fixture('loja-curitiba'))

    const resultado = await criarHttpLojaRepository(cliente).obter(slug('curitiba'))

    expect(cliente.chamadas.map((chamada) => chamada.caminho)).toEqual(['/lojas/curitiba'])
    expect(resultado.ok && resultado.valor.cidade).toBe('Curitiba')
  })

  test('404 vira LojaNaoEncontrada', async () => {
    const cliente = criarClienteHttpFalso()
    cliente.programarFalha('/lojas/florianopolis', naoEncontrado('Loja não encontrada'))

    const resultado = await criarHttpLojaRepository(cliente).obter(slug('florianopolis'))

    expect(resultado).toEqual({
      ok: false,
      erro: { tipo: 'LojaNaoEncontrada', slug: 'florianopolis' },
    })
  })

  test('resposta sem mapa.embed vira ErroDeContrato com o endpoint e o caminho', async () => {
    const cliente = criarClienteHttpFalso()
    const loja = fixture('loja-curitiba')
    loja.mapa = { link: 'https://goo.gl/maps/JVwDw5Xw4fx' }
    cliente.programarSucesso('/lojas/curitiba', loja)

    const resultado = await criarHttpLojaRepository(cliente).obter(slug('curitiba'))

    expect(resultado).toMatchObject({
      ok: false,
      erro: { tipo: 'ErroDeContrato', endpoint: 'GET /lojas/curitiba', caminho: 'mapa.embed' },
    })
  })

  test('500 e falha de rede viram ErroDeRede, nos dois métodos', async () => {
    const cliente = criarClienteHttpFalso()
    cliente.programarFalha('/lojas', erroDeRede('a API respondeu 500'))
    cliente.programarFalha('/lojas/curitiba', erroDeRede('falha ao chamar GET /lojas/curitiba'))
    const repositorio = criarHttpLojaRepository(cliente)

    await expect(repositorio.listar()).resolves.toMatchObject({
      ok: false,
      erro: { tipo: 'ErroDeRede' },
    })
    await expect(repositorio.obter(slug('curitiba'))).resolves.toMatchObject({
      ok: false,
      erro: { tipo: 'ErroDeRede' },
    })
  })

  test('erro que não cabe na porta (404 no hub, 422) vira ErroDeContrato', async () => {
    const cliente = criarClienteHttpFalso()
    cliente.programarFalha('/lojas', naoEncontrado('sumiu'))
    cliente.programarFalha('/lojas/curitiba', erroDeValidacao([]))
    const repositorio = criarHttpLojaRepository(cliente)

    await expect(repositorio.listar()).resolves.toMatchObject({
      ok: false,
      erro: { tipo: 'ErroDeContrato', endpoint: 'GET /lojas' },
    })
    await expect(repositorio.obter(slug('curitiba'))).resolves.toMatchObject({
      ok: false,
      erro: { tipo: 'ErroDeContrato', endpoint: 'GET /lojas/{slug}' },
    })
  })
})
