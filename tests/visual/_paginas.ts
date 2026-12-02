// T-1310: as páginas comparadas e a captura do protótipo de cada uma. A lista é usada pelo teste e
// por scripts/copiar-referencias-visuais.ts.
export const TAMANHOS = ['computador', 'celular'] as const

export type PaginaVisual = { readonly captura: string; readonly caminho: string }

export const PAGINAS_VISUAIS: readonly PaginaVisual[] = [
  { captura: 'loja-curitiba', caminho: '/lojas/curitiba' },
  { captura: 'loja-curitiba-sem-banners', caminho: '/lojas/curitiba-sem-banners' },
  { captura: 'lojas', caminho: '/lojas' },
  { captura: 'sobre-nos', caminho: '/sobre-nos' },
  { captura: 'politica-trocas-e-devolucoes', caminho: '/ajuda/trocas-e-devolucoes' },
  { captura: 'politica-perguntas-frequentes', caminho: '/ajuda/perguntas-frequentes' },
  { captura: 'home', caminho: '/' },
  { captura: 'categoria-pneus-para-carros', caminho: '/c/pneus-para-carros' },
  {
    captura: 'produto-3084',
    caminho:
      '/p/3084/pneu-hankook-ventus-prime-2-k115-225-45-r17-91v-pneu-original-hyundai-i30-e-vw-golf',
  },
  { captura: 'produto-4360-sem-estoque', caminho: '/p/4360/pneu-nexen-nfera-su4-185-60-r14-82h' },
  { captura: 'comparar', caminho: '/comparar' },
]
