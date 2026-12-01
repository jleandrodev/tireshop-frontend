import { z } from 'zod'
import { ProdutoSchema } from './produto.schema'

// T-0807 · REQ-08-17 (docs/api/openapi.yaml, ProdutosParaComparar): `GET /produtos/comparar`
// devolve `{ itens: Produto[] }` — o mesmo `ProdutoSchema` da página de produto, sem duplicar.
// Código inexistente é omitido da lista, por isso nenhum mínimo de itens aqui.
export const ProdutosParaCompararSchema = z.object({
  itens: z.array(ProdutoSchema),
})

export type ProdutosParaCompararDTO = z.infer<typeof ProdutosParaCompararSchema>
