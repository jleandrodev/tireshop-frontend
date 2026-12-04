// T-1306 · REQ-13-05 (spec 13, seção 6): exceções do axe. Nenhuma entra sem a regra, o seletor e o
// motivo; a auditoria (auditoria-axe.spec.ts) só ignora a violação daquela regra naquele seletor.
// Lista vazia: nenhuma página-modelo precisou de exceção de regra.

export type ExcecaoDoAxe = {
  /** O id da regra do axe (ex.: `color-contrast`). */
  readonly regra: string
  /** O seletor CSS do elemento, como o axe o reporta em `target`. */
  readonly seletor: string
  readonly motivo: string
}

export const EXCECOES_DO_AXE: readonly ExcecaoDoAxe[] = []

/** Iframes de terceiros em que o axe não entra (o `iframe` em si continua conferido: `frame-title`).
 *  O conteúdo deles não é nosso e muda sem aviso — achado na T-1306: o player do YouTube tem
 *  `aria-prohibited-attr` e `aria-allowed-attr` dentro dele. */
export const FRAMES_DE_TERCEIROS: readonly { seletor: string; motivo: string }[] = [
  {
    seletor: 'iframe[src*="youtube"]',
    motivo: 'player do YouTube (Sobre nós), carregado só depois do toque; conteúdo do Google',
  },
  {
    seletor: 'iframe[src*="google.com/maps"]',
    motivo: 'mapa do Google (página de loja e hub), iframe lazy; conteúdo do Google',
  },
]
