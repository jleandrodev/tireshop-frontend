// T-1304 · REQ-13-01 (spec 13, seção 6): a lista única de páginas-modelo que todas as auditorias
// do módulo 13 percorrem (SEO, JSON-LD, axe, carga, privacidade). Acrescentar uma página aqui a
// põe em todas as auditorias de uma vez.
//
// T-1305: a tabela de JSON-LD por tipo de página (spec 13, seção 4) também mora aqui, como dado:
// `obrigatorios` tem de aparecer; `permitidos` pode aparecer (ex.: `FAQPage` quando há perguntas).
// Nenhum outro `@type` de página é aceito.

export type TipoDePagina =
  | 'home'
  | 'listagem'
  | 'produto'
  | 'comparar'
  | 'politica'
  | 'sobre-nos'
  | 'contato'
  | 'hub'
  | 'loja'
  | 'blog'
  | 'blog-categoria'
  | 'artigo'
  | 'autores'
  | 'autor'
  | 'landing-page'
  | 'nao-encontrada'

export type PaginaModelo = {
  readonly nome: string
  readonly caminho: string
  readonly tipo: TipoDePagina
  /** `site`: o layout do e-commerce; `loja`: o da página de loja física (ADR 0009). */
  readonly layout: 'site' | 'loja'
  readonly status: 200 | 404
  /** Um trecho do conteúdo principal que tem de estar no HTML do servidor (vem das fixtures). */
  readonly textoPrincipal: string
  readonly jsonLd: {
    readonly obrigatorios: readonly string[]
    readonly permitidos: readonly string[]
  }
  /** Página cuja maior imagem da primeira dobra é o LCP medido pelo Lighthouse (T-1308/T-1309). */
  readonly lcp?: boolean
}

export const PAGINAS_MODELO: readonly PaginaModelo[] = [
  {
    nome: 'Home',
    caminho: '/',
    tipo: 'home',
    layout: 'site',
    status: 200,
    textoPrincipal: 'Loja de pneus TireShop: referência em confiança e variedade desde 2001',
    jsonLd: { obrigatorios: ['FAQPage'], permitidos: [] },
    lcp: true,
  },
  {
    nome: 'Listagem de departamento',
    caminho: '/c/pneus-para-carros',
    tipo: 'listagem',
    layout: 'site',
    status: 200,
    textoPrincipal: 'Pneus para carros: o que saber antes de comprar',
    jsonLd: { obrigatorios: ['BreadcrumbList'], permitidos: ['FAQPage'] },
    lcp: true,
  },
  {
    nome: 'Listagem de medida',
    caminho: '/c/225-45-r17',
    tipo: 'listagem',
    layout: 'site',
    status: 200,
    textoPrincipal: 'Pneus 225/45 R17: o que saber antes de comprar',
    jsonLd: { obrigatorios: ['BreadcrumbList'], permitidos: ['FAQPage'] },
  },
  {
    nome: 'Produto',
    caminho:
      '/p/3084/pneu-hankook-ventus-prime-2-k115-225-45-r17-91v-pneu-original-hyundai-i30-e-vw-golf',
    tipo: 'produto',
    layout: 'site',
    status: 200,
    textoPrincipal: 'Pneu Hankook Ventus Prime 2 K115 225/45 R17 91V',
    jsonLd: { obrigatorios: ['Product', 'BreadcrumbList'], permitidos: [] },
    lcp: true,
  },
  {
    nome: 'Produto com giro 360°',
    caminho: '/p/3016/pneu-yokohama-g058-cv-235-55-r18-100v',
    tipo: 'produto',
    layout: 'site',
    status: 200,
    textoPrincipal: 'Pneu Yokohama G058 CV 235/55 R18 100V',
    jsonLd: { obrigatorios: ['Product', 'BreadcrumbList'], permitidos: [] },
  },
  {
    nome: 'Produto sem estoque',
    caminho: '/p/4360/pneu-nexen-nfera-su4-185-60-r14-82h',
    tipo: 'produto',
    layout: 'site',
    status: 200,
    textoPrincipal: 'Pneu Nexen Nfera-SU4 185/60 R14 82H',
    jsonLd: { obrigatorios: ['Product', 'BreadcrumbList'], permitidos: [] },
  },
  {
    nome: 'Comparar',
    caminho: '/comparar',
    tipo: 'comparar',
    layout: 'site',
    status: 200,
    textoPrincipal: 'Comparar pneus',
    // Spec 08: o Comparar emite as migalhas; o que houver tem de ser válido.
    jsonLd: { obrigatorios: [], permitidos: ['BreadcrumbList'] },
  },
  {
    nome: 'Política de trocas',
    caminho: '/ajuda/trocas-e-devolucoes',
    tipo: 'politica',
    layout: 'site',
    status: 200,
    textoPrincipal: 'Caso tenha comprado o produto e ele precise ser trocado ou devolvido',
    jsonLd: { obrigatorios: ['BreadcrumbList'], permitidos: ['FAQPage'] },
  },
  {
    nome: 'Perguntas frequentes',
    caminho: '/ajuda/perguntas-frequentes',
    tipo: 'politica',
    layout: 'site',
    status: 200,
    textoPrincipal: 'TireShop tem loja física?',
    jsonLd: { obrigatorios: ['BreadcrumbList', 'FAQPage'], permitidos: [] },
  },
  {
    nome: 'Sobre nós',
    caminho: '/sobre-nos',
    tipo: 'sobre-nos',
    layout: 'site',
    status: 200,
    textoPrincipal: 'é uma das pioneiras no e-commerce de pneus no Brasil',
    jsonLd: { obrigatorios: ['BreadcrumbList'], permitidos: [] },
  },
  {
    nome: 'Contato',
    caminho: '/contato',
    tipo: 'contato',
    layout: 'site',
    status: 200,
    textoPrincipal: 'Fale com a gente do jeito que preferir',
    jsonLd: { obrigatorios: ['BreadcrumbList', 'FAQPage'], permitidos: [] },
  },
  {
    nome: 'Hub de lojas',
    caminho: '/lojas',
    tipo: 'hub',
    layout: 'site',
    status: 200,
    textoPrincipal: 'A TireShop tem 5 lojas físicas',
    jsonLd: { obrigatorios: ['BreadcrumbList', 'FAQPage'], permitidos: [] },
  },
  {
    nome: 'Loja Curitiba',
    caminho: '/lojas/curitiba',
    tipo: 'loja',
    layout: 'loja',
    status: 200,
    textoPrincipal: 'TireShop Autocenter Curitiba',
    jsonLd: { obrigatorios: ['AutomotiveBusiness'], permitidos: ['FAQPage'] },
  },
  {
    nome: 'Loja Novo Hamburgo',
    caminho: '/lojas/novo-hamburgo',
    tipo: 'loja',
    layout: 'loja',
    status: 200,
    textoPrincipal: 'TireShop Autocenter Novo Hamburgo',
    jsonLd: { obrigatorios: ['AutomotiveBusiness'], permitidos: ['FAQPage'] },
  },
  {
    nome: 'Loja sem banners',
    caminho: '/lojas/curitiba-sem-banners',
    tipo: 'loja',
    layout: 'loja',
    status: 200,
    textoPrincipal: 'TireShop Autocenter Curitiba',
    jsonLd: { obrigatorios: ['AutomotiveBusiness'], permitidos: ['FAQPage'] },
  },
  {
    nome: 'Blog',
    caminho: '/blog',
    tipo: 'blog',
    layout: 'site',
    status: 200,
    textoPrincipal: 'Blog TireShop: tudo sobre pneus, manutenção e automobilismo',
    jsonLd: { obrigatorios: ['CollectionPage', 'BreadcrumbList'], permitidos: [] },
  },
  {
    nome: 'Categoria do blog',
    caminho: '/blog/categoria/pneus',
    tipo: 'blog-categoria',
    layout: 'site',
    status: 200,
    textoPrincipal: 'Como escolher, usar e cuidar do pneu.',
    jsonLd: { obrigatorios: ['CollectionPage', 'BreadcrumbList'], permitidos: [] },
  },
  {
    nome: 'Artigo do blog',
    caminho: '/blog/pneu-ressecado',
    tipo: 'artigo',
    layout: 'site',
    status: 200,
    textoPrincipal: 'A segurança no trânsito começa pela atenção aos detalhes do veículo',
    jsonLd: { obrigatorios: ['BlogPosting', 'BreadcrumbList'], permitidos: [] },
    lcp: true,
  },
  {
    nome: 'Autores do blog',
    caminho: '/blog/autores',
    tipo: 'autores',
    layout: 'site',
    status: 200,
    textoPrincipal: 'Fundada em 2001, a TireShop se consolidou como uma referência',
    jsonLd: { obrigatorios: ['CollectionPage', 'BreadcrumbList'], permitidos: [] },
  },
  {
    nome: 'Autor do blog',
    caminho: '/blog/autor/tireshop',
    tipo: 'autor',
    layout: 'site',
    status: 200,
    textoPrincipal: 'Fundada em 2001, a TireShop se consolidou como uma referência',
    jsonLd: { obrigatorios: ['ProfilePage', 'BreadcrumbList'], permitidos: [] },
  },
  // T-2109 · REQ-21-03, REQ-21-06: a landing page modelo (conteúdo de exemplo, `noindex`). Sem
  // migalhas; o `FAQPage` sai do bloco de perguntas.
  {
    nome: 'Landing page modelo',
    caminho: '/lp/modelo',
    tipo: 'landing-page',
    layout: 'site',
    status: 200,
    textoPrincipal: 'O aro 17 é a medida mais comum em sedãs médios',
    jsonLd: { obrigatorios: ['FAQPage'], permitidos: [] },
  },
  {
    nome: 'Não encontrada',
    caminho: '/isto-nao-existe',
    tipo: 'nao-encontrada',
    layout: 'site',
    status: 404,
    textoPrincipal: 'Página não encontrada',
    jsonLd: { obrigatorios: [], permitidos: [] },
  },
]

/** As páginas que existem (sem a de não encontrado): as que têm canônica e JSON-LD. */
export const PAGINAS_INDEXAVEIS = PAGINAS_MODELO.filter((pagina) => pagina.status === 200)
