import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { criarClienteHttpFalso, erroDeRede, naoEncontrado } from '#layers/shared'
import { criarHttpConteudoRepository } from './http-conteudo-repository'

// T-0903 · REQ-09-01, REQ-09-17 (ADR 0003): `GET /home` pelo `ClienteHttp`, validado pelo
// `PaginaInicialSchema` e traduzido pelo mapper.

const raiz = join(import.meta.dirname, '..', '..', '..', '..')

function fixture(): Record<string, unknown> {
  return JSON.parse(readFileSync(join(raiz, 'mocks', 'fixtures', 'home.json'), 'utf8')) as Record<
    string,
    unknown
  >
}

describe('criarHttpConteudoRepository.paginaInicial', () => {
  test('busca GET /home e devolve a PaginaInicial', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso('/home', fixture())

    const resultado = await criarHttpConteudoRepository(clienteHttp).paginaInicial()

    if (!resultado.ok) throw new Error('esperava sucesso: ' + JSON.stringify(resultado.erro))
    expect(resultado.valor.banners).toHaveLength(3)
    expect(clienteHttp.chamadas).toEqual([
      { metodo: 'GET', caminho: '/home', corpo: undefined, consulta: undefined },
    ])
  })

  test('falha de rede vira ErroDeRede', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarFalha('/home', erroDeRede('tempo esgotado'))

    const resultado = await criarHttpConteudoRepository(clienteHttp).paginaInicial()

    expect(resultado).toMatchObject({ ok: false, erro: { tipo: 'ErroDeRede' } })
  })

  test('resposta fora do contrato vira ErroDeContrato, com o endpoint e o caminho', async () => {
    const clienteHttp = criarClienteHttpFalso()
    const home = fixture()
    delete home.textoApoio
    clienteHttp.programarSucesso('/home', home)

    const resultado = await criarHttpConteudoRepository(clienteHttp).paginaInicial()

    expect(resultado).toMatchObject({
      ok: false,
      erro: { tipo: 'ErroDeContrato', endpoint: 'GET /home', caminho: 'textoApoio' },
    })
  })

  test('404 inesperado vira ErroDeContrato', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarFalha('/home', naoEncontrado('Não encontrado'))

    const resultado = await criarHttpConteudoRepository(clienteHttp).paginaInicial()

    expect(resultado).toMatchObject({ ok: false, erro: { tipo: 'ErroDeContrato' } })
  })
})
