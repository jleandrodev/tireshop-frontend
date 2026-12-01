import { z } from 'zod'
import { BlocoDeTextoSchema } from './bloco-de-texto.schema'

// T-1005 · REQ-10-13 (docs/api/openapi.yaml, ListaDePoliticas e Politica): o contrato de
// `GET /politicas` e `GET /politicas/{slug}`. Sem `.strict()`: campo a mais é ignorado (como em
// pagina-inicial.schema.ts). `atualizadoEm` é uma data de verdade ("AAAA-MM-DD").
export const ListaDePoliticasSchema = z.object({
  itens: z.array(
    z.object({
      slug: z.string(),
      rotuloMenu: z.string(),
      icone: z.string(),
    }),
  ),
})

export const PoliticaSchema = z.object({
  slug: z.string(),
  titulo: z.string(),
  rotuloMenu: z.string(),
  icone: z.string(),
  blocos: z.array(BlocoDeTextoSchema),
  contatoHtml: z.string().nullable(),
  atualizadoEm: z.iso.date(),
  seo: z.object({ titulo: z.string(), descricao: z.string() }),
})

export type ListaDePoliticasDTO = z.infer<typeof ListaDePoliticasSchema>
export type PoliticaDTO = z.infer<typeof PoliticaSchema>
