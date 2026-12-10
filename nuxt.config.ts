import { fileURLToPath } from 'node:url'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2026-11-01',
  // SSR é decisão de arquitetura (ADR 0001); fica explícito para ninguém desligar por engano.
  ssr: true,
  devtools: { enabled: false },
  // T-1304 (REQ-13-01): o idioma do documento, no HTML do servidor.
  // QA: ícones do site (o pneu do logotipo), em app.head para valer também na 404 e na 500.
  app: {
    head: {
      htmlAttrs: { lang: 'pt-BR' },
      link: [
        { rel: 'icon', href: '/favicon.ico', sizes: '48x48' },
        { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
        { rel: 'manifest', href: '/site.webmanifest' },
      ],
      meta: [{ name: 'theme-color', content: '#FBAD30' }],
    },
  },
  // T-0008 (REQ-00-07, ADR 0003): a base da API, exposta ao cliente. "/api/mock" liga o mock
  // interno (server/api/mock/**); qualquer outro valor desliga-o (server/utils/mock.ts).
  // T-0118 (REQ-01-19): o tempo limite do ClienteHttp, também público — o cliente (navegador)
  // decide quando desistir, não só o servidor.
  runtimeConfig: {
    public: {
      apiBase: '/api/mock',
      apiTempoLimiteMs: 8000,
      // T-0609: a página do carrinho e o checkout são do cliente (fora da entrega); falta ele
      // dizer a URL (Pendências do módulo 06). NUXT_PUBLIC_URL_DO_CARRINHO troca sem build.
      urlDoCarrinho: '/cart',
      // T-1443: o checkout fica fora deste repositório. Vazio = "Finalizar compra" avisa que o
      // pagamento não está ligado neste ambiente (NUXT_PUBLIC_URL_DO_CHECKOUT).
      urlDoCheckout: '',
      // T-1706 (ADR 0016): o contêiner do Google Tag Manager. Vazio = nenhum pedido a terceiros;
      // só carrega depois do aceite (NUXT_PUBLIC_GTM_ID).
      gtmId: '',
      // T-1302/T-1303 (REQ-13-02, REQ-13-04, ADR 0011): a origem oficial (canônica, JSON-LD,
      // sitemap e robots.txt) e se o ambiente pode ser indexado. Só produção liga
      // NUXT_PUBLIC_INDEXAVEL=true; sem a variável, nada é indexado (homologação a salvo).
      siteUrl: 'http://localhost:3000',
      indexavel: false,
    },
  },
  // T-1012 (spec 10, seção 6): o texto das políticas muda pouco — cache longo, revalidado em
  // segundo plano a cada dia (stale-while-revalidate), pela CDN/proxy na frente do Nuxt. Só o
  // cabeçalho, não o `swr: 86400` do Nitro: o cache interno do Nitro renderiza a página com um
  // evento sintético, sem a origem da requisição, e o `ClienteHttp` do servidor (que prefixa a
  // `apiBase` relativa com essa origem, T-0205) falhava como `ErroDeRede` (achado no e2e).
  // T-1108 (spec 11): o Sobre nós segue a mesma regra.
  routeRules: {
    // T-1439 (ADR 0015): páginas com dado de uma pessoa nunca ficam em cache compartilhado.
    '/entrar': { headers: { 'cache-control': 'private, no-store' } },
    '/recuperar-senha': { headers: { 'cache-control': 'private, no-store' } },
    '/minha-conta': { headers: { 'cache-control': 'private, no-store' } },
    '/minha-conta/**': { headers: { 'cache-control': 'private, no-store' } },
    '/ajuda/**': { headers: { 'cache-control': 'public, s-maxage=86400, stale-while-revalidate' } },
    '/sobre-nos': {
      headers: { 'cache-control': 'public, s-maxage=86400, stale-while-revalidate' },
    },
    // T-1613 (spec 16): o blog é editorial e revalida a cada hora.
    '/blog': { headers: { 'cache-control': 'public, s-maxage=3600, stale-while-revalidate' } },
    '/blog/**': { headers: { 'cache-control': 'public, s-maxage=3600, stale-while-revalidate' } },
    // T-1449: contato é conteúdo editorial, como o Sobre nós.
    '/contato': {
      headers: { 'cache-control': 'public, s-maxage=86400, stale-while-revalidate' },
    },
    // T-1214/T-1226 (spec 12): o hub revalida a cada hora; a página de loja, a cada 10 minutos
    // (banners e vitrine mudam mais). Mesma regra de só mandar o cabeçalho para a CDN.
    '/lojas': { headers: { 'cache-control': 'public, s-maxage=3600, stale-while-revalidate' } },
    '/lojas/**': { headers: { 'cache-control': 'public, s-maxage=600, stale-while-revalidate' } },
    // T-2105 (spec 21): a landing page é editorial e revalida a cada hora, como o blog.
    '/lp/**': { headers: { 'cache-control': 'public, s-maxage=3600, stale-while-revalidate' } },
  },

  // T-0005 (REQ-00-04, ADR 0006): tokens, fontes e componentes do protótipo, em toda página. As
  // folhas de página (catalogo, comparar, home, institucional) ficam em app/assets/css/ para
  // import explícito de cada página, não entram aqui.
  css: [
    '~/assets/css/tokens.css',
    '~/assets/css/tokens-web.css',
    '~/assets/css/tokens-acao.css',
    '~/assets/css/tokens-terceiros.css',
    '~/assets/css/tokens-fonts-web.css',
    '~/assets/css/base.css',
    '~/assets/css/componentes.css',
  ],
  // T-0004 (REQ-00-03, ADR 0002): o kernel compartilhado e as sete layers de contexto. O Nuxt já
  // descobre tudo em layers/* por convenção; listar aqui deixa a ordem explícita e documentada,
  // em vez de depender só da varredura automática.
  extends: [
    './layers/shared',
    './layers/catalogo',
    './layers/carrinho',
    './layers/entrega',
    './layers/lojas',
    './layers/conteudo',
    './layers/avaliacoes',
    './layers/relacionamento',
    './layers/conta',
    './layers/blog',
  ],
  // T-0120 (REQ-01-10...REQ-01-20): a página de prova dos componentes do kernel, só fora de
  // produção — não é conteúdo de verdade, é onde o e2e exercita cada componente de `shared/ui`.
  hooks: {
    'pages:extend'(pages) {
      if (process.env.NODE_ENV === 'production') return
      pages.push({
        name: 'prova-kernel',
        path: '/_prova/kernel',
        file: fileURLToPath(new URL('./tests/e2e/_paginas-de-prova/kernel.vue', import.meta.url)),
      })
      // T-0213 (REQ-02-17): lança um erro 500 de propósito, pro e2e conferir `app/error.vue`.
      pages.push({
        name: 'prova-erro',
        path: '/_prova/erro',
        file: fileURLToPath(new URL('./tests/e2e/_paginas-de-prova/erro.vue', import.meta.url)),
      })
      // T-0219 (REQ-02-15): uma barra fixa de prova, pro e2e conferir que o WhatsApp não a cobre.
      pages.push({
        name: 'prova-barra-fixa',
        path: '/_prova/barra-fixa',
        file: fileURLToPath(
          new URL('./tests/e2e/_paginas-de-prova/barra-fixa.vue', import.meta.url),
        ),
      })
      // T-0513 (REQ-05-10): o filtro compacto fora de uma página de produto/política de verdade
      // (módulos 04/10/11, ainda não existem) — só pro e2e medir altura/largura.
      pages.push({
        name: 'prova-filtro-compacto',
        path: '/_prova/filtro-compacto',
        file: fileURLToPath(
          new URL('./tests/e2e/_paginas-de-prova/filtro-compacto.vue', import.meta.url),
        ),
      })
      // T-1301 (REQ-13-10): uma página que depende do recurso principal da API, para o e2e
      // provocar o 500 com `?_falha=500` e conferir que nenhum detalhe do erro vaza.
      pages.push({
        name: 'prova-recurso-principal',
        path: '/_prova/recurso-principal',
        file: fileURLToPath(
          new URL('./tests/e2e/_paginas-de-prova/recurso-principal.vue', import.meta.url),
        ),
      })
    },
  },
})
