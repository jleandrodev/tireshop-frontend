// T-0105 · REQ-01-06 (ADR 0008): toda URL interna sai daqui, e só daqui (docs/design/mapa-prototipo.md
// "Páginas"); `resolverRota` faz o caminho de volta, inclusive reconhecendo o padrão legado do
// site atual (`/<n>/<n>/Texto_Com_Underscore`).

function comAncora(caminho: string, opcoes?: { ancora?: string }): string {
  return opcoes?.ancora ? `${caminho}#${opcoes.ancora}` : caminho
}

function comPagina(base: string, opcoes?: { pagina?: number }): string {
  const pagina = opcoes?.pagina ?? 1
  return pagina > 1 ? `${base}?pagina=${pagina}` : base
}

export const rotas = {
  home: (opcoes?: { ancora?: string }): string => comAncora('/', opcoes),

  categoria: (slug: string, opcoes?: { pagina?: number }): string =>
    comPagina(`/c/${slug}`, opcoes),

  produto: ({ id, slug }: { id: string; slug: string }): string => `/p/${id}/${slug}`,

  politica: (slug: string): string => `/ajuda/${slug}`,

  sobreNos: (): string => '/sobre-nos',

  lojas: (): string => '/lojas',

  loja: (slug: string): string => `/lojas/${slug}`,

  comparar: (ids: readonly string[] = []): string =>
    ids.length > 0 ? `/comparar?p=${ids.join(',')}` : '/comparar',

  carrinho: (): string => '/cart',

  contato: (): string => '/contato',

  // T-2105 · REQ-21-01: a landing page em blocos (conteúdo de `GET /paginas/{slug}`).
  lp: (slug: string): string => `/lp/${slug}`,

  // T-2002 · REQ-20-02: a busca do blog é a própria home, com `?busca=` (e a página, se houver).
  blog: (opcoes?: { pagina?: number; busca?: string }): string => {
    if (!opcoes?.busca) return comPagina('/blog', opcoes)
    const consulta = new URLSearchParams({ busca: opcoes.busca })
    if ((opcoes.pagina ?? 1) > 1) consulta.set('pagina', String(opcoes.pagina))
    return `/blog?${consulta.toString()}`
  },

  blogCategoria: (slug: string, opcoes?: { pagina?: number }): string =>
    comPagina(`/blog/categoria/${slug}`, opcoes),

  blogArtigo: (slug: string, opcoes?: { ancora?: string }): string =>
    comAncora(`/blog/${slug}`, opcoes),

  blogAutores: (): string => '/blog/autores',

  blogAutor: (slug: string, opcoes?: { pagina?: number }): string =>
    comPagina(`/blog/autor/${slug}`, opcoes),

  entrar: (opcoes?: { voltar?: string; aba?: 'cadastro' }): string => {
    const consulta = new URLSearchParams()
    if (opcoes?.aba) consulta.set('aba', opcoes.aba)
    if (opcoes?.voltar) consulta.set('voltar', opcoes.voltar)
    const texto = consulta.toString()
    return texto ? `/entrar?${texto}` : '/entrar'
  },

  recuperarSenha: (): string => '/recuperar-senha',

  minhaConta: (): string => '/minha-conta',

  meusPedidos: (): string => '/minha-conta/pedidos',

  pedido: (numero: string): string => `/minha-conta/pedidos/${encodeURIComponent(numero)}`,

  meusDados: (): string => '/minha-conta/dados',

  meusEnderecos: (): string => '/minha-conta/enderecos',
}

export type RotaResolvida =
  | { tipo: 'home' }
  | { tipo: 'categoria'; slug: string; pagina: number }
  | { tipo: 'produto'; id: string; slug: string }
  | { tipo: 'politica'; slug: string }
  | { tipo: 'sobreNos' }
  | { tipo: 'lojas' }
  | { tipo: 'loja'; slug: string }
  | { tipo: 'comparar'; ids: string[] }
  | { tipo: 'carrinho' }
  | { tipo: 'contato' }
  | { tipo: 'lp'; slug: string }
  | { tipo: 'entrar' }
  | { tipo: 'recuperarSenha' }
  | { tipo: 'minhaConta' }
  | { tipo: 'meusPedidos' }
  | { tipo: 'pedido'; numero: string }
  | { tipo: 'meusDados' }
  | { tipo: 'meusEnderecos' }
  | { tipo: 'blog'; pagina: number }
  | { tipo: 'blogCategoria'; slug: string; pagina: number }
  | { tipo: 'blogArtigo'; slug: string }
  | { tipo: 'blogAutores' }
  | { tipo: 'blogAutor'; slug: string; pagina: number }
  | { tipo: 'legado'; caminho: string }
  | { tipo: 'desconhecida' }

const PAGINAS_FIXAS = {
  '/cart': 'carrinho',
  '/contato': 'contato',
  '/entrar': 'entrar',
  '/recuperar-senha': 'recuperarSenha',
  '/minha-conta': 'minhaConta',
  '/minha-conta/pedidos': 'meusPedidos',
  '/minha-conta/dados': 'meusDados',
  '/minha-conta/enderecos': 'meusEnderecos',
} as const

/** T-1439: um destino de "voltar" só vale se for um caminho deste site (nada de redirecionar para
 *  fora depois do login). */
export function caminhoDeVolta(valor: unknown, padrao: string = rotas.minhaConta()): string {
  if (typeof valor !== 'string' || !/^\/(?![\/\\])[^\\\s]*$/.test(valor)) return padrao
  return valor
}

const REGEX_LEGADO = /^\/\d+\/\d+\/[A-Za-z0-9_-]+$/

function paginaDa(consulta: URLSearchParams): number {
  const pagina = Number(consulta.get('pagina') ?? '1')
  return Number.isFinite(pagina) ? pagina : 1
}

/** T-1613: `/blog` e o que está abaixo; `autores`, `autor` e `categoria` nunca são artigo. */
function resolverBlog(pathname: string, consulta: URLSearchParams): RotaResolvida | undefined {
  if (pathname === '/blog') return { tipo: 'blog', pagina: paginaDa(consulta) }
  if (pathname === '/blog/autores') return { tipo: 'blogAutores' }
  const partes = pathname.match(/^\/blog\/(categoria|autor)\/([^/]+)$/)
  if (partes) {
    const tipo = partes[1] === 'categoria' ? 'blogCategoria' : 'blogAutor'
    return { tipo, slug: partes[2]!, pagina: paginaDa(consulta) }
  }
  const artigo = pathname.match(/^\/blog\/([^/]+)$/)
  if (artigo && artigo[1] !== 'categoria' && artigo[1] !== 'autor') {
    return { tipo: 'blogArtigo', slug: artigo[1]! }
  }
  return undefined
}

/** `caminho` pode trazer `?consulta` e `#ancora`; só o `pathname` entra no reconhecimento de rota. */
export function resolverRota(caminho: string): RotaResolvida {
  const url = new URL(caminho, 'http://localhost')
  const { pathname } = url

  if (pathname === '/') return { tipo: 'home' }
  if (pathname === '/sobre-nos') return { tipo: 'sobreNos' }
  if (pathname === '/lojas') return { tipo: 'lojas' }
  if (pathname === '/comparar') {
    const ids = url.searchParams.get('p')
    return { tipo: 'comparar', ids: ids ? ids.split(',') : [] }
  }

  const blog = resolverBlog(pathname, url.searchParams)
  if (blog) return blog

  const fixa = PAGINAS_FIXAS[pathname as keyof typeof PAGINAS_FIXAS]
  if (fixa) return { tipo: fixa }

  const pedido = pathname.match(/^\/minha-conta\/pedidos\/([^/]+)$/)
  if (pedido) return { tipo: 'pedido', numero: decodeURIComponent(pedido[1]!) }

  const categoria = pathname.match(/^\/c\/([^/]+)$/)
  if (categoria) {
    return { tipo: 'categoria', slug: categoria[1]!, pagina: paginaDa(url.searchParams) }
  }

  const produto = pathname.match(/^\/p\/([^/]+)\/([^/]+)$/)
  if (produto) return { tipo: 'produto', id: produto[1]!, slug: produto[2]! }

  const loja = pathname.match(/^\/lojas\/([^/]+)$/)
  if (loja) return { tipo: 'loja', slug: loja[1]! }

  const lp = pathname.match(/^\/lp\/([^/]+)$/)
  if (lp) return { tipo: 'lp', slug: lp[1]! }

  const politica = pathname.match(/^\/ajuda\/([^/]+)$/)
  if (politica) return { tipo: 'politica', slug: politica[1]! }

  if (REGEX_LEGADO.test(pathname)) return { tipo: 'legado', caminho: pathname }

  return { tipo: 'desconhecida' }
}

/** `interno`: caminho relativo (gerado por rotas.*). `externo`: URL absoluta (outro domínio ou
 *  não — uma URL absoluta não é mantida por este app). `ausente`: sem link. */
export function classificarHref(href: string | null): 'interno' | 'externo' | 'ausente' {
  if (href === null) return 'ausente'
  return /^[a-z][a-z0-9+.-]*:/i.test(href) ? 'externo' : 'interno'
}
