import { z } from 'zod'

// T-1208 · REQ-12-25 (docs/api/openapi.yaml, LojaResumo): sem `.strict()` de propósito — campo
// desconhecido é ignorado, não rejeitado (mesmo padrão dos outros contextos). As partes comuns ao
// hub e à loja (imagem, texto de apoio, FAQ, SEO) moram aqui e são reusadas por `loja.schema.ts`.
export const ImagemSchema = z.object({
  src: z.string(),
  largura: z.number().int().min(1),
  altura: z.number().int().min(1),
  alt: z.string(),
})

export const TextoDeApoioSchema = z.object({
  titulo: z.string().nullable(),
  html: z.string(),
})

export const ItemDeFaqSchema = z.object({
  pergunta: z.string(),
  respostaHtml: z.string(),
})

export const SeoSchema = z.object({
  titulo: z.string(),
  descricao: z.string(),
})

export const LojaResumoSchema = z.object({
  slug: z.string(),
  cidade: z.string(),
  uf: z.string().length(2),
  nome: z.string(),
  endereco: z.object({
    logradouro: z.string(),
    cidade: z.string(),
    uf: z.string(),
  }),
  horario: z.array(z.string()).min(1),
  telefone: z.string(),
  whatsapp: z.array(z.string()).min(1),
  foto: ImagemSchema,
  servicosResumo: z.array(z.string()),
  agendamentoUrl: z.string().nullable(),
  mapaUrl: z.string(),
})

export type ImagemDTO = z.infer<typeof ImagemSchema>
export type TextoDeApoioDTO = z.infer<typeof TextoDeApoioSchema>
export type ItemDeFaqDTO = z.infer<typeof ItemDeFaqSchema>
export type LojaResumoDTO = z.infer<typeof LojaResumoSchema>
