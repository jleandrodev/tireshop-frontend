import { z } from 'zod'
import { BlocoDeTextoSchema, ImagemSchema } from './bloco-de-texto.schema'

// T-1104 · REQ-11-13 (docs/api/openapi.yaml, Institucional; ADR 0004): o contrato de
// `GET /institucional`. Sem `.strict()`: campo a mais é ignorado. `secoes[].titulo` é `null` na
// seção de abertura.
export const InstitucionalSchema = z.object({
  titulo: z.string(),
  secoes: z.array(
    z.object({
      titulo: z.string().nullable(),
      blocos: z.array(BlocoDeTextoSchema),
    }),
  ),
  fatos: z.array(z.object({ titulo: z.string(), texto: z.string() })),
  lojasTexto: z.string(),
  estoque: z.object({
    titulo: z.string(),
    blocos: z.array(BlocoDeTextoSchema),
    fotos: z.array(ImagemSchema),
  }),
  seo: z.object({ titulo: z.string(), descricao: z.string() }),
})

export type InstitucionalDTO = z.infer<typeof InstitucionalSchema>
