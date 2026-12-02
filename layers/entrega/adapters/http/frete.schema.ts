import { z } from 'zod'

// T-0411 · REQ-04-09 (docs/api/openapi.yaml, PedidoDeSimulacao e SimulacaoDeFrete). Sem
// `.strict()`: campo desconhecido é ignorado. T-1311: `ilustrativo` é obrigatório no OpenAPI e
// passa a ser exigido aqui também (o Zod não pode ser mais frouxo); o mapper continua sem usá-lo.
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
  ilustrativo: z.boolean(),
})

export type PedidoDeSimulacaoDTO = z.infer<typeof PedidoDeSimulacaoSchema>
export type SimulacaoDeFreteDTO = z.infer<typeof SimulacaoDeFreteSchema>
