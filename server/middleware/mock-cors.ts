// T-1312 · REQ-13-11: CORS do mock para a aplicação em outra origem (ver `cabecalhosDeCors`). Só
// em `/api/mock/**`; o pedido de pré-voo (`OPTIONS`) termina aqui, com 204.
import { defineEventHandler, getRequestHeader, setResponseHeaders, setResponseStatus } from 'h3'
import { BASE_INTERNA, cabecalhosDeCors } from '../utils/mock'

export default defineEventHandler((event) => {
  if (!event.path.startsWith(`${BASE_INTERNA}/`)) return
  const cabecalhos = cabecalhosDeCors(
    getRequestHeader(event, 'origin'),
    process.env.MOCK_CORS_ORIGENS,
  )
  if (!cabecalhos) return

  setResponseHeaders(event, cabecalhos)
  if (event.method === 'OPTIONS') {
    setResponseStatus(event, 204)
    return ''
  }
})
