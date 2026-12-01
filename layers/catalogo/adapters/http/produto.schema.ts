import { z } from 'zod'
import { ProdutoResumoSchema } from './produto-resumo.schema'

// T-0409 · REQ-04-02..REQ-04-20 (docs/api/openapi.yaml, Produto): o DTO de `GET /produtos/{id}` —
// tudo de `ProdutoResumo`, mais o detalhe. Sem `.strict()`, como os outros schemas: campo
// desconhecido é ignorado. `galeria` exige ao menos uma imagem (a foto principal).
const ImagemSchema = z.object({
  src: z.string(),
  largura: z.number(),
  altura: z.number(),
  alt: z.string(),
})

const DinheiroSchema = z.object({
  centavos: z.number().int(),
  moeda: z.literal('BRL'),
})

export const ProdutoSchema = ProdutoResumoSchema.extend({
  ean: z.string().nullable(),
  originalDe: z.string().nullable(),
  indiceCarga: z.object({ codigo: z.string(), kg: z.number() }).nullable(),
  indiceVelocidade: z.object({ codigo: z.string(), kmh: z.number() }).nullable(),
  galeria: z.array(ImagemSchema).min(1),
  giro360: z
    .object({ quadros: z.array(z.string()), largura: z.number(), altura: z.number() })
    .nullable(),
  descricaoHtml: z.string(),
  ficha: z.array(z.object({ rotulo: z.string(), valor: z.string() })),
  inmetro: ImagemSchema.nullable(),
  veiculos: z.array(
    z.object({
      fabricante: z.string(),
      modelo: z.string(),
      versao: z.string(),
      ano: z.string(),
    }),
  ),
  garantia: z.string().nullable(),
  formasPagamento: z.array(
    z.object({
      rotulo: z.string(),
      parcelas: z.number().int(),
      valorParcela: DinheiroSchema,
      observacao: z.string().nullable(),
    }),
  ),
  previsaoChegada: z.string().nullable(),
  migalhas: z.array(z.object({ rotulo: z.string(), href: z.string().nullable() })),
  faq: z.array(z.object({ pergunta: z.string(), respostaHtml: z.string() })),
  seo: z.object({ titulo: z.string(), descricao: z.string() }),
})

export type ProdutoDTO = z.infer<typeof ProdutoSchema>
