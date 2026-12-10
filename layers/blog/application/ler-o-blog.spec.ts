import { describe, expect, test } from 'vitest'
import { erroDeRede } from '#layers/shared'
import { criarBlogRepositoryFalso } from './__falsos__/blog-falso'
import {
  listarArtigos,
  obterArtigo,
  obterAutor,
  buscaDaConsulta,
  obterCategoriaDoBlog,
  paginaDaConsulta,
} from './ler-o-blog'

// T-1606 · REQ-16-01 a REQ-16-04
describe('leituras do blog', () => {
  test.each([
    ['artigo', obterArtigo],
    ['categoria', obterCategoriaDoBlog],
    ['autor', obterAutor],
  ] as const)(
    '%s: slug inválido é página que não existe, sem chamar a porta',
    async (_n, obter) => {
      const repositorio = criarBlogRepositoryFalso()

      const resultado = await obter(repositorio, 'Não Vale')

      expect(resultado).toMatchObject({ ok: false, erro: { tipo: 'NaoEncontrado' } })
      expect(repositorio.chamadas).toEqual([])
    },
  )

  test.each(['categoria', 'autores', 'autor'])('o slug reservado %s não é artigo', async (slug) => {
    const resultado = await obterArtigo(criarBlogRepositoryFalso(), slug)

    expect(resultado.ok).toBe(false)
  })

  test('com slug válido, pergunta à porta e repassa a falha', async () => {
    const repositorio = criarBlogRepositoryFalso()
    repositorio.programarFalha('artigo', erroDeRede('caiu'))

    const falhou = await obterArtigo(repositorio, 'quando-trocar-o-pneu')
    const voltou = await obterArtigo(repositorio, 'quando-trocar-o-pneu')

    expect(falhou).toMatchObject({ ok: false, erro: { tipo: 'ErroDeRede' } })
    expect(voltou.ok).toBe(true)
    expect(repositorio.chamadas).toHaveLength(2)
  })

  test('listarArtigos recusa página menor que 1 e repassa o filtro', async () => {
    const repositorio = criarBlogRepositoryFalso()

    expect((await listarArtigos(repositorio, { pagina: 0 })).ok).toBe(false)
    await listarArtigos(repositorio, { pagina: 2, categoria: 'pneus' })

    expect(repositorio.chamadas).toEqual([
      { metodo: 'artigos', argumentos: [{ pagina: 2, categoria: 'pneus' }] },
    ])
  })

  // T-2002 · REQ-20-02
  test('a busca vai aparada e com até 80 caracteres; em branco, não vai', async () => {
    const repositorio = criarBlogRepositoryFalso()

    await listarArtigos(repositorio, { pagina: 1, busca: '  pneu   novo ' })
    await listarArtigos(repositorio, { pagina: 1, busca: '   ' })
    await listarArtigos(repositorio, { pagina: 1, busca: 'a'.repeat(120) })

    expect(repositorio.chamadas.map((c) => c.argumentos[0])).toEqual([
      { pagina: 1, busca: 'pneu novo' },
      { pagina: 1 },
      { pagina: 1, busca: 'a'.repeat(80) },
    ])
  })

  test.each([
    [undefined, undefined],
    ['', undefined],
    [' calibragem ', 'calibragem'],
    [['rodizio', 'x'], 'rodizio'],
    [7, undefined],
  ])('?busca=%j vira %j', (valor, esperado) => {
    expect(buscaDaConsulta(valor)).toBe(esperado)
  })

  test.each([
    [undefined, 1],
    ['3', 3],
    [['2', '5'], 2],
    ['0', 1],
    ['abc', 1],
    ['1.5', 1],
  ])('paginaDaConsulta(%j) é %i', (entrada, pagina) => {
    expect(paginaDaConsulta(entrada)).toBe(pagina)
  })
})
