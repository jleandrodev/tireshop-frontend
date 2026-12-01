// T-1002 · REQ-10-02: o menu lateral das políticas — a lista de `GET /politicas`, na ordem da API,
// com um item marcado (o da página aberta) e só um. A URL de cada item é da tela (`rotas.politica`).
export type ResumoDePolitica = {
  readonly slug: string
  readonly rotuloMenu: string
  readonly icone: string
}

export type ItemDoMenuDePoliticas = ResumoDePolitica & { readonly ativo: boolean }

/** Função pura: slug que não está na lista deixa todos os itens inativos. */
export function menuDePoliticas(
  resumos: readonly ResumoDePolitica[],
  slugAtual: string,
): readonly ItemDoMenuDePoliticas[] {
  return resumos.map((resumo) => ({ ...resumo, ativo: resumo.slug === slugAtual }))
}
