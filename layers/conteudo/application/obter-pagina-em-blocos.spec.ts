import { describe, expect, test } from 'vitest'
import { erroDeRede } from '#layers/shared'
import { criarConteudoRepositoryFalso } from './__falsos__/conteudo-repository-falso'
import { metadadosDaPaginaEmBlocos } from './metadados-da-pagina-em-blocos'
import { obterPaginaEmBlocos } from './obter-pagina-em-blocos'
import { umaPaginaEmBlocos } from '../domain/__fabricas__/pagina-em-blocos'

// T-2103 · REQ-21-02, REQ-21-05 e T-2104 · REQ-21-06: a LP pelo slug e os metadados dela.

describe('obterPaginaEmBlocos', () => {
  test('devolve a página do slug', async () => {
    const repositorio = criarConteudoRepositoryFalso()

    const resultado = await obterPaginaEmBlocos(repositorio, 'modelo')

    expect(resultado.ok && resultado.valor.slug).toBe('modelo')
    expect(repositorio.chamadas.pagina).toEqual(['modelo'])
  })

  test('slug inexistente ou com formato inválido é PaginaNaoEncontrada (o inválido nem chega à porta)', async () => {
    const repositorio = criarConteudoRepositoryFalso()

    expect(await obterPaginaEmBlocos(repositorio, 'nao-existe')).toMatchObject({
      ok: false,
      erro: { tipo: 'PaginaNaoEncontrada' },
    })
    expect(await obterPaginaEmBlocos(repositorio, '../etc')).toMatchObject({
      ok: false,
      erro: { tipo: 'PaginaNaoEncontrada' },
    })
    expect(repositorio.chamadas.pagina).toEqual(['nao-existe'])
  })

  test('falha de rede sai como Result', async () => {
    const repositorio = criarConteudoRepositoryFalso()
    repositorio.programarFalhaDaPaginaEmBlocos(erroDeRede('500'))

    expect(await obterPaginaEmBlocos(repositorio, 'modelo')).toMatchObject({
      ok: false,
      erro: { tipo: 'ErroDeRede' },
    })
  })
})

describe('metadadosDaPaginaEmBlocos', () => {
  const origem = 'https://www.tireshop.com.br'

  test('título, descrição e canônica /lp/{slug}; noindex enquanto não for indexável', () => {
    const metadados = metadadosDaPaginaEmBlocos(umaPaginaEmBlocos(), origem)

    expect(metadados.titulo).toBe('Pneus aro 17: campanha de exemplo | TireShop')
    expect(metadados.canonica).toBe('https://www.tireshop.com.br/lp/modelo')
    expect(metadados.robots).toBe('noindex, follow')
  })

  test('indexável vira index, follow', () => {
    const pagina = umaPaginaEmBlocos({ indexavel: true })

    expect(metadadosDaPaginaEmBlocos(pagina, origem).robots).toBe('index, follow')
  })

  test('com perguntas, um FAQPage; sem perguntas, nenhum JSON-LD', () => {
    const comPerguntas = metadadosDaPaginaEmBlocos(umaPaginaEmBlocos(), origem)
    const semPerguntas = metadadosDaPaginaEmBlocos(umaPaginaEmBlocos({ blocos: [] }), origem)

    expect(comPerguntas.jsonLd).toHaveLength(1)
    expect(comPerguntas.jsonLd[0]).toMatchObject({ '@type': 'FAQPage' })
    expect(semPerguntas.jsonLd).toEqual([])
  })
})
