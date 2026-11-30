import { z } from 'zod'

// T-0310 · REQ-03-01, REQ-03-16 (docs/api/openapi.yaml, Categoria): sem `.strict()` de
// propósito — campo desconhecido é ignorado, não rejeitado.
const ImagemSchema = z.object({
  src: z.string(),
  largura: z.number(),
  altura: z.number(),
  alt: z.string(),
})

const DepartamentoSchema = z.object({
  slug: z.string(),
  nome: z.string(),
  icone: z.string(),
})

const TextoDeApoioSchema = z.object({
  titulo: z.string().nullable(),
  html: z.string(),
})

const BuscaSchema = z.object({
  aba: z.enum(['medida', 'aro', 'veiculo']),
  largura: z.number().nullable(),
  altura: z.number().nullable(),
  aro: z.string().nullable(),
})

const MigalhaSchema = z.object({
  rotulo: z.string(),
  href: z.string().nullable(),
})

const ItemDeFaqSchema = z.object({
  pergunta: z.string(),
  respostaHtml: z.string(),
})

const SeoSchema = z.object({
  titulo: z.string(),
  descricao: z.string(),
})

export const CategoriaSchema = z.object({
  slug: z.string(),
  tipo: z.enum(['departamento', 'aro', 'medida', 'marca']),
  titulo: z.string(),
  departamento: DepartamentoSchema.nullable(),
  arte: z.object({
    computador: ImagemSchema,
    celular: ImagemSchema,
    href: z.string().nullable(),
  }),
  busca: BuscaSchema,
  selecao: z.record(z.string(), z.string()),
  migalhas: z.array(MigalhaSchema),
  textoApoio: TextoDeApoioSchema.nullable(),
  faq: z.array(ItemDeFaqSchema),
  seo: SeoSchema,
  ilustrativo: z.boolean(),
})

export type CategoriaDTO = z.infer<typeof CategoriaSchema>
