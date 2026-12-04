import { z } from 'zod'
import { ConfirmacaoSchema } from './newsletter.schema'

// T-1446 · REQ-14-16 (ADR 0004): o contrato de POST /contato — PROPOSTA ao backend.
export const MensagemDeContatoSchema = z.object({
  nome: z.string(),
  email: z.string(),
  telefone: z.string().regex(/^\d{10,11}$/),
  assunto: z.enum(['pedido', 'entrega', 'troca_garantia', 'produto', 'outro']),
  numeroPedido: z.string().nullable(),
  mensagem: z.string().min(10).max(2000),
})

export const ConfirmacaoDoContatoSchema = ConfirmacaoSchema
