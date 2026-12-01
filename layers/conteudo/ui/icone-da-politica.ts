// T-1010 · REQ-10-02: os ícones de `GET /politicas` já são nomes do sprite (Lucide, T-0007). O
// conteúdo é editável: um nome que o sprite não tem cai no ícone padrão, sem quebrar o item.
const ICONES_CONHECIDOS: ReadonlySet<string> = new Set([
  'truck',
  'credit-card',
  'shield-check',
  'package',
  'lock',
  'file-text',
  'shopping-cart',
  'message-circle',
])

export const ICONE_PADRAO_DA_POLITICA = 'file-text'

export function iconeDaPolitica(nome: string): string {
  return ICONES_CONHECIDOS.has(nome) ? nome : ICONE_PADRAO_DA_POLITICA
}
