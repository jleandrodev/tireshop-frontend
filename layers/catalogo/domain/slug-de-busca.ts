import type { Medida } from './medida'

// T-0504 · REQ-05-08, REQ-05-11 (docs/domain/catalogo.md): o único lugar que sabe o formato do
// slug de uma categoria de medida ou de aro — a rota nunca é montada com texto solto em outro
// lugar (sempre por aqui, seguido de `rotas.categoria`).
export function slugDaMedida(medida: Medida): string {
  return `${medida.largura}-${medida.altura}-r${medida.aro}`.toLowerCase()
}

// Só "carros" por agora (ver Pendências, T-0504): o aro de outros departamentos (motos,
// caminhões...) ainda não tem uma categoria própria resolvida aqui.
export function slugDoAro(aro: string): string {
  return `carros-aro-${aro}`.toLowerCase()
}
