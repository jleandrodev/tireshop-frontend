import { z } from 'zod'

// T-0412 · REQ-04-21 (docs/api/openapi.yaml, PedidoDeAviso): o corpo de `POST /produtos/{id}/
// avise-me`. A resposta é a mesma `Confirmacao` da newsletter (`ConfirmacaoSchema`, em
// newsletter.schema.ts) — reaproveitada, não duplicada.
export const PedidoDeAvisoSchema = z.object({
  email: z.string(),
})
