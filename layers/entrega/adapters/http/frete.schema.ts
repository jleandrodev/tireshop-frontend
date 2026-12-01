import { z } from 'zod'

// T-0411 · REQ-04-09 (docs/api/openapi.yaml, PedidoDeSimulacao e SimulacaoDeFrete). Sem
// `.strict()`: `ilustrativo` (o mock marca que o frete é de mentira) é ignorado de propósito.
export const PedidoDeSimulacaoSchema = z.object({
  cep: z.string().regex(/^\d{8}$/),
  itens: z
    .array(z.object({ produtoId: z.string(), quantidade: z.number().int().min(1).max(8) }))
    .min(1),
  tipo: z.enum(['endereco', 'oficina']),
})

export const SimulacaoDeFreteSchema = z.object({
  prazo: z.object({
    minimoDiasUteis: z.number().int(),
    maximoDiasUteis: z.number().int(),
  }),
  frete: z.object({
    tipo: z.enum(['gratis', 'valor', 'a_calcular']),
    valor: z.object({ centavos: z.number().int(), moeda: z.literal('BRL') }).nullable(),
  }),
  mensagem: z.string(),
})

export type PedidoDeSimulacaoDTO = z.infer<typeof PedidoDeSimulacaoSchema>
export type SimulacaoDeFreteDTO = z.infer<typeof SimulacaoDeFreteSchema>
