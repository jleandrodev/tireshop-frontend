import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { criarClienteHttpFalso, erroDeRede, naoEncontrado, Slug } from '#layers/shared'
import { criarHttpConteudoRepository } from './http-conteudo-repository'

// T-1006 · REQ-10-10, REQ-10-11, REQ-10-13 (ADR 0003): `GET /politicas` e `GET /politicas/{slug}`
// pelo `ClienteHttp`, validados pelo schema e traduzidos pelo mapper.

const raiz = join(import.meta.dirname, '..', '..', '..', '..')

function ler(nome: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(raiz, 'mocks', 'fixtures', nome), 'utf8')) as Record<
    string,
    unknown
  >
}

function garantia(): Record<string, unknown> {
  const politicas = ler('_base/politicas.json') as unknown as Array<Record<string, unknown>>
  return politicas.find((politica) => politica.slug === 'garantia')!
}

function slug(valor: string): Slug {
  const resultado = Slug.de(valor)
  if (!resultado.ok) throw new Error(valor)
  return resultado.valor
}

describe('criarHttpConteudoRepository.politicas', () => {
  test('chama GET /politicas e devolve os resumos', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso('/politicas', ler('politicas.json'))

    const resultado = await criarHttpConteudoRepository(clienteHttp).politicas()

    expect(resultado.ok && resultado.valor.map((item) => item.rotuloMenu).slice(0, 2)).toEqual([
      'Prazo de Entrega',
      'Formas de Pagamento',
    ])
    expect(clienteHttp.chamadas).toEqual([
      { metodo: 'GET', caminho: '/politicas', corpo: undefined, consulta: undefined },
    ])
  })

  test('500 e falha de rede viram ErroDeRede', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarFalha('/politicas', erroDeRede('a API respondeu 500'))

    expect(await criarHttpConteudoRepository(clienteHttp).politicas()).toMatchObject({
      ok: false,
      erro: { tipo: 'ErroDeRede' },
    })
  })

  test('404 inesperado na lista vira ErroDeContrato', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarFalha('/politicas', naoEncontrado('Não encontrado'))

    expect(await criarHttpConteudoRepository(clienteHttp).politicas()).toMatchObject({
      ok: false,
      erro: { tipo: 'ErroDeContrato', endpoint: 'GET /politicas' },
    })
  })
})

describe('criarHttpConteudoRepository.politica', () => {
  test("politica('garantia') chama GET /politicas/garantia", async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso('/politicas/garantia', garantia())

    const resultado = await criarHttpConteudoRepository(clienteHttp).politica(slug('garantia'))

    expect(resultado.ok && resultado.valor.titulo).toBe('Politica de Garantia')
    expect(clienteHttp.chamadas.map((chamada) => chamada.caminho)).toEqual(['/politicas/garantia'])
  })

  test('404 vira PaginaNaoEncontrada', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarFalha('/politicas/nao-existe', naoEncontrado('Página não encontrada'))

    expect(await criarHttpConteudoRepository(clienteHttp).politica(slug('nao-existe'))).toEqual({
      ok: false,
      erro: { tipo: 'PaginaNaoEncontrada', slug: 'nao-existe' },
    })
  })

  test('resposta sem blocos vira ErroDeContrato com o endpoint e o caminho blocos', async () => {
    const clienteHttp = criarClienteHttpFalso()
    const { blocos: _blocos, ...semBlocos } = garantia()
    clienteHttp.programarSucesso('/politicas/garantia', semBlocos)

    expect(await criarHttpConteudoRepository(clienteHttp).politica(slug('garantia'))).toMatchObject(
      {
        ok: false,
        erro: { tipo: 'ErroDeContrato', endpoint: 'GET /politicas/garantia', caminho: 'blocos' },
      },
    )
  })

  test('500 e falha de rede viram ErroDeRede', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarFalha('/politicas/garantia', erroDeRede('falha ao chamar'))

    expect(await criarHttpConteudoRepository(clienteHttp).politica(slug('garantia'))).toMatchObject(
      { ok: false, erro: { tipo: 'ErroDeRede' } },
    )
  })
})
