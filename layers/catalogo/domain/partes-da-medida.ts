// Ajuste do cliente (01/12/2026) · Comparar: o seletor filtra por Largura, Altura e Aro separados,
// mas a faceta `medida` da API traz o rótulo inteiro ("225/45 R17", "235/75 R17,5").
export type PartesDaMedida = {
  readonly largura: string
  readonly altura: string
  readonly aro: string
}

const REGEX_ROTULO = /^(\d+)\s*\/\s*(\d+)\s*R\s*(\S+)$/i

/** Separa o rótulo da medida em largura, altura e aro; `undefined` se não tiver esse formato. */
export function partesDaMedida(rotulo: string): PartesDaMedida | undefined {
  const match = REGEX_ROTULO.exec(rotulo.trim())
  if (!match) return undefined
  return { largura: match[1]!, altura: match[2]!, aro: match[3]! }
}
