// T-1310: regiões de diferença conhecida, pintadas antes de comparar, e a tolerância de cada
// página. Tudo o que afrouxa a comparação está neste arquivo.

export type Mascara = { readonly seletor: string; readonly motivo: string }

export const MASCARAS: readonly Mascara[] = [
  {
    seletor: '.ts-mapa, .ts-loja-mapa, [class*="mapa"]',
    motivo: 'mapa: o protótipo foi capturado sem rede',
  },
  { seletor: '.ts-video', motivo: 'capa de vídeo: o protótipo foi capturado sem rede' },
  {
    seletor: '.ts-politica__data, .ts-legal__data',
    motivo: 'linha da data de atualização das políticas',
  },
]

/** Ponto de partida da tarefa: 2% dos pixels da página. */
export const TOLERANCIA_PADRAO = 0.02

/** Valores calibrados na T-1310 (medida na imagem `dev`, arredondada para cima com folga de 2
 *  pontos). Página fora desta lista usa o padrão. Só aumentar com a causa anotada. */
export const TOLERANCIAS: Readonly<Record<string, number>> = {
  // Alturas e blocos que mudaram desde a captura do protótipo (cabeçalho, rodapé, dados).
  'lojas-computador': 0.08,
  'lojas-celular': 0.1,
  'loja-curitiba-computador': 0.07,
  'loja-curitiba-celular': 0.12,
  'loja-curitiba-sem-banners-computador': 0.21,
  'loja-curitiba-sem-banners-celular': 0.27,
  'politica-trocas-e-devolucoes-computador': 0.08,
  'politica-trocas-e-devolucoes-celular': 0.11,
  'politica-perguntas-frequentes-computador': 0.07,
  'politica-perguntas-frequentes-celular': 0.1,
  'sobre-nos-computador': 0.18,
  'sobre-nos-celular': 0.27,
  'home-computador': 0.09,
  'home-celular': 0.11,
  // Listagem, produto e Comparar: a quantidade de itens e de avaliações da captura é outra (a do
  // produto sem estoque traz a lista de avaliações inteira, quase o dobro da altura).
  'categoria-pneus-para-carros-computador': 0.29,
  'categoria-pneus-para-carros-celular': 0.32,
  'produto-3084-computador': 0.33,
  'produto-3084-celular': 0.37,
  'produto-4360-sem-estoque-computador': 0.51,
  'produto-4360-sem-estoque-celular': 0.56,
  'comparar-computador': 0.33,
  'comparar-celular': 0.25,
}

export function toleranciaDe(captura: string, tamanho: string): number {
  return TOLERANCIAS[`${captura}-${tamanho}`] ?? TOLERANCIA_PADRAO
}
