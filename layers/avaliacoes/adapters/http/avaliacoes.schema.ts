import { z } from 'zod'

// T-0705 · REQ-07-02, REQ-07-03, REQ-07-04 (docs/api/openapi.yaml: Avaliacao, ResumoDeAvaliacoes e
// FatiaDeAvaliacoes). Sem `.strict()`: campo desconhecido é ignorado (o backend pode acrescentar).
export const AvaliacaoSchema = z.object({
  id: z.string(),
  autor: z.string(),
  iniciais: z.string().min(1).max(2),
  cidade: z.string().nullable(),
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'data no formato AAAA-MM-DD'),
  nota: z.number().int().min(1).max(5),
  texto: z.string(),
})

export const ResumoDeAvaliacoesSchema = z.object({
  nota: z.number().min(1).max(5),
  total: z.number().int().min(0),
  destaques: z.array(AvaliacaoSchema),
  ilustrativo: z.boolean(),
})

export const FatiaDeAvaliacoesSchema = z.object({
  itens: z.array(AvaliacaoSchema),
  deslocamento: z.number().int().min(0),
  limite: z.number().int().min(1),
  total: z.number().int().min(0),
  ilustrativo: z.boolean(),
})

export type AvaliacaoDTO = z.infer<typeof AvaliacaoSchema>
export type ResumoDeAvaliacoesDTO = z.infer<typeof ResumoDeAvaliacoesSchema>
export type FatiaDeAvaliacoesDTO = z.infer<typeof FatiaDeAvaliacoesSchema>
