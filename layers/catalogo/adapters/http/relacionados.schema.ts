import { z } from 'zod'
import { ProdutoResumoSchema } from './produto-resumo.schema'

// T-0410 · REQ-04-17 (docs/api/openapi.yaml, ListaSimplesDeProdutos): `GET /produtos/{id}/
// relacionados` devolve `{ itens: ProdutoResumo[] }`; lista vazia é resposta válida.
export const RelacionadosSchema = z.object({
  itens: z.array(ProdutoResumoSchema),
})

export type RelacionadosDTO = z.infer<typeof RelacionadosSchema>
