import { describe, expect, test } from 'vitest'
import { caminhoDeVolta, classificarHref, resolverRota, rotas } from './rotas'

// T-0105 · REQ-01-06 (ADR 0008): toda URL interna sai de rotas.*; resolverRota faz o caminho de
// volta. Rotas de docs/design/mapa-prototipo.md.

describe('rotas', () => {
  test('home', () => {
    expect(rotas.home()).toBe('/')
    expect(rotas.home({ ancora: 'faq-medida' })).toBe('/#faq-medida')
  })

  test('categoria', () => {
    expect(rotas.categoria('pneus-para-carros')).toBe('/c/pneus-para-carros')
    expect(rotas.categoria('pneus-para-carros', { pagina: 2 })).toBe(
      '/c/pneus-para-carros?pagina=2',
    )
    expect(rotas.categoria('pneus-para-carros', { pagina: 1 })).toBe('/c/pneus-para-carros')
  })

  test('produto', () => {
    expect(
      rotas.produto({ id: '3084', slug: 'pneu-hankook-ventus-prime-2-k115-225-45-r17-91v' }),
    ).toBe('/p/3084/pneu-hankook-ventus-prime-2-k115-225-45-r17-91v')
  })

  test('politica, sobreNos, lojas e loja', () => {
    expect(rotas.politica('trocas-e-devolucoes')).toBe('/ajuda/trocas-e-devolucoes')
    expect(rotas.sobreNos()).toBe('/sobre-nos')
    expect(rotas.lojas()).toBe('/lojas')
    expect(rotas.loja('curitiba')).toBe('/lojas/curitiba')
  })

  test('comparar', () => {
    expect(rotas.comparar(['3084', '3026'])).toBe('/comparar?p=3084,3026')
    expect(rotas.comparar([])).toBe('/comparar')
    expect(rotas.comparar()).toBe('/comparar')
  })
})

describe('resolverRota: o caminho de volta de cada URL gerada acima', () => {
  test.each([
    ['/', { tipo: 'home' }],
    ['/#faq-medida', { tipo: 'home' }],
    ['/c/pneus-para-carros', { tipo: 'categoria', slug: 'pneus-para-carros', pagina: 1 }],
    ['/c/pneus-para-carros?pagina=2', { tipo: 'categoria', slug: 'pneus-para-carros', pagina: 2 }],
    [
      '/p/3084/pneu-hankook-ventus-prime-2-k115-225-45-r17-91v',
      { tipo: 'produto', id: '3084', slug: 'pneu-hankook-ventus-prime-2-k115-225-45-r17-91v' },
    ],
    ['/ajuda/trocas-e-devolucoes', { tipo: 'politica', slug: 'trocas-e-devolucoes' }],
    ['/sobre-nos', { tipo: 'sobreNos' }],
    ['/lojas', { tipo: 'lojas' }],
    ['/lojas/curitiba', { tipo: 'loja', slug: 'curitiba' }],
    ['/comparar?p=3084,3026', { tipo: 'comparar', ids: ['3084', '3026'] }],
    ['/comparar', { tipo: 'comparar', ids: [] }],
  ])('%s', (caminho, esperado) => {
    expect(resolverRota(caminho)).toEqual(esperado)
  })

  test('caminho legado vira { tipo: "legado", caminho }', () => {
    expect(resolverRota('/1/5/Pneus-para-carros_Pneu-Aro-17')).toEqual({
      tipo: 'legado',
      caminho: '/1/5/Pneus-para-carros_Pneu-Aro-17',
    })
  })

  test('caminho desconhecido vira { tipo: "desconhecida" }', () => {
    expect(resolverRota('/isto-nao-existe/em-lugar-nenhum')).toEqual({ tipo: 'desconhecida' })
  })
})

describe('classificarHref', () => {
  test('interno para caminho relativo', () => {
    expect(classificarHref('/c/hankook')).toBe('interno')
  })

  test('externo para URL absoluta', () => {
    expect(classificarHref('https://www.tireshop.com.br/Blog')).toBe('externo')
  })

  test('ausente para null', () => {
    expect(classificarHref(null)).toBe('ausente')
  })
})

describe('as rotas das áreas novas (T-1439, T-1443, T-1449)', () => {
  test.each([
    [rotas.carrinho(), '/cart', { tipo: 'carrinho' }],
    [rotas.contato(), '/contato', { tipo: 'contato' }],
    [rotas.entrar(), '/entrar', { tipo: 'entrar' }],
    [rotas.recuperarSenha(), '/recuperar-senha', { tipo: 'recuperarSenha' }],
    [rotas.minhaConta(), '/minha-conta', { tipo: 'minhaConta' }],
    [rotas.meusPedidos(), '/minha-conta/pedidos', { tipo: 'meusPedidos' }],
    [rotas.pedido('TS-1'), '/minha-conta/pedidos/TS-1', { tipo: 'pedido', numero: 'TS-1' }],
    [rotas.meusDados(), '/minha-conta/dados', { tipo: 'meusDados' }],
    [rotas.meusEnderecos(), '/minha-conta/enderecos', { tipo: 'meusEnderecos' }],
  ])('%s é %s e volta pelo resolverRota', (gerada, esperada, resolvida) => {
    expect(gerada).toBe(esperada)
    expect(resolverRota(gerada)).toEqual(resolvida)
  })

  test('entrar leva a aba e o caminho de volta na consulta', () => {
    expect(rotas.entrar({ aba: 'cadastro' })).toBe('/entrar?aba=cadastro')
    expect(rotas.entrar({ voltar: '/minha-conta/pedidos' })).toBe(
      '/entrar?voltar=%2Fminha-conta%2Fpedidos',
    )
  })

  test.each([
    ['/minha-conta/dados', '/minha-conta/dados'],
    ['//outro.site', '/minha-conta'],
    ['/\\outro.site', '/minha-conta'],
    ['https://outro.site', '/minha-conta'],
    [undefined, '/minha-conta'],
    [['/a'], '/minha-conta'],
  ])('caminhoDeVolta(%s) é %s', (entrada, saida) => {
    expect(caminhoDeVolta(entrada)).toBe(saida)
  })
})

// T-1613 · REQ-16-01: as rotas do blog e o caminho de volta.
describe('rotas do blog', () => {
  test.each([
    [rotas.blog(), '/blog', { tipo: 'blog', pagina: 1 }],
    [rotas.blog({ pagina: 3 }), '/blog?pagina=3', { tipo: 'blog', pagina: 3 }],
    [
      rotas.blogCategoria('pneus', { pagina: 2 }),
      '/blog/categoria/pneus?pagina=2',
      { tipo: 'blogCategoria', slug: 'pneus', pagina: 2 },
    ],
    [
      rotas.blogArtigo('pneu-careca'),
      '/blog/pneu-careca',
      { tipo: 'blogArtigo', slug: 'pneu-careca' },
    ],
    [rotas.blogAutores(), '/blog/autores', { tipo: 'blogAutores' }],
    [
      rotas.blogAutor('tireshop'),
      '/blog/autor/tireshop',
      { tipo: 'blogAutor', slug: 'tireshop', pagina: 1 },
    ],
  ])('%s', (gerada, esperada, resolvida) => {
    expect(gerada).toBe(esperada)
    expect(resolverRota(gerada)).toEqual(resolvida)
  })

  // T-2002 · REQ-20-02
  test('a busca do blog vai na consulta, com a página depois dela', () => {
    expect(rotas.blog({ busca: 'pneu novo' })).toBe('/blog?busca=pneu+novo')
    expect(rotas.blog({ busca: 'aro 17', pagina: 2 })).toBe('/blog?busca=aro+17&pagina=2')
    expect(rotas.blog({ busca: '', pagina: 2 })).toBe('/blog?pagina=2')
    expect(resolverRota(rotas.blog({ busca: 'x', pagina: 3 }))).toEqual({ tipo: 'blog', pagina: 3 })
  })

  test('as palavras reservadas não viram artigo', () => {
    expect(resolverRota('/blog/categoria')).toEqual({ tipo: 'desconhecida' })
    expect(resolverRota('/blog/autor')).toEqual({ tipo: 'desconhecida' })
  })
})

// T-2105 · REQ-21-01: a landing page em blocos.
describe('rota da landing page', () => {
  test('rotas.lp("modelo") é /lp/modelo e volta como { tipo: lp, slug }', () => {
    expect(rotas.lp('modelo')).toBe('/lp/modelo')
    expect(resolverRota('/lp/modelo')).toEqual({ tipo: 'lp', slug: 'modelo' })
  })

  test('/lp sozinho e /lp/a/b não são landing page', () => {
    expect(resolverRota('/lp')).toEqual({ tipo: 'desconhecida' })
    expect(resolverRota('/lp/a/b')).toEqual({ tipo: 'desconhecida' })
  })
})
