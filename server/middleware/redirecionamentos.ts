// T-1503 · REQ-15-05 (ADR 0008): 301 das URLs do site atual, antes de chegar às páginas.
import { defineEventHandler, sendRedirect } from 'h3'
import { redirecionamentoLegado } from '../../layers/shared/routing/legado'

export default defineEventHandler((event) => {
  if (event.method !== 'GET' && event.method !== 'HEAD') return
  const destino = redirecionamentoLegado(event.path)
  if (destino) return sendRedirect(event, destino, 301)
})
