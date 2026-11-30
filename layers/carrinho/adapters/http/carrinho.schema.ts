import { z } from 'zod'

// T-0604 · REQ-06-04 (docs/api/openapi.yaml, Carrinho): sem `.strict()` de propósito — campo
// desconhecido é ignorado (mesmo padrão de produto-resumo.schema.ts). `produto` fica como
// `z.unknown()`: quem valida e mapeia o produto é `lerProdutoResumo` (Catálogo), no mapper — este
// schema não duplica os ~15 campos de `ProdutoResumoSchema`.
const DinheiroSchema = z.object({
  centavos: z.number().int(),
  moeda: z.literal('BRL'),
})

const ParcelamentoSchema = z.object({
  total: DinheiroSchema,
  parcelas: z.number(),
  valorParcela: DinheiroSchema,
})

export const CarrinhoSchema = z.object({
  itens: z.array(
    z.object({
      produto: z.unknown(),
      quantidade: z.number().int().min(1).max(8),
      subtotalAVista: DinheiroSchema,
    }),
  ),
  totais: z.object({
    quantidade: z.number().int().min(0),
    aVista: DinheiroSchema,
    parcelado: ParcelamentoSchema,
  }),
})

export type CarrinhoDTO = z.infer<typeof CarrinhoSchema>
