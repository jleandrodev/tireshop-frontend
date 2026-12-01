// T-0909 · REQ-09-05, REQ-09-08, REQ-09-11: os nomes curtos de ícone de `GET /home` ("pix",
// "nota"…) viram símbolos do sprite (T-0007), num mapa só — o mesmo do protótipo
// (`tools/hifi/build.py`: ICONE_BENEFICIO e ICONE_SEG). Nome desconhecido cai no ícone padrão, sem
// erro (o conteúdo é editável; a tela não pode quebrar por um ícone novo).
const ICONES: Readonly<Record<string, string>> = {
  // benefícios
  pix: 'badge-percent',
  cartao: 'credit-card',
  frete: 'truck',
  brasil: 'map-pin',
  // Compre com segurança
  nota: 'file-text',
  rastreio: 'route',
  whatsapp: 'message-circle',
  cadeado: 'lock',
}

export const ICONE_PADRAO = 'circle'

/** As duas opções de entrega não têm ícone no contrato: a primeira é a casa, a segunda a oficina. */
export const ICONES_DA_ENTREGA: readonly string[] = ['house', 'wrench']

export function iconeDaHome(nome: string): string {
  return ICONES[nome] ?? ICONE_PADRAO
}

export function iconeDaEntrega(indice: number): string {
  return ICONES_DA_ENTREGA[indice] ?? ICONE_PADRAO
}
