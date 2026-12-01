import { z } from 'zod'
import {
  ItemDeFaqSchema,
  LojaResumoSchema,
  SeoSchema,
  TextoDeApoioSchema,
} from './loja-resumo.schema'

// T-1208 · REQ-12-25 (docs/api/openapi.yaml, HubDeLojas): `GET /lojas`.
export const HubDeLojasSchema = z.object({
  titulo: z.string(),
  intro: z.string(),
  lojas: z.array(LojaResumoSchema),
  textoApoio: TextoDeApoioSchema.nullable(),
  faq: z.array(ItemDeFaqSchema),
  seo: SeoSchema,
})

export type HubDeLojasDTO = z.infer<typeof HubDeLojasSchema>
