import { z } from 'zod'

// T-0903 · REQ-09-01, REQ-09-12, REQ-09-13, REQ-09-17 (docs/api/openapi.yaml, PaginaInicial): o
// contrato de `GET /home`. Sem `.strict()` (campo desconhecido é ignorado, como em
// navegacao.schema.ts). Duas regras a mais que o OpenAPI escreve só em prosa: a data do artigo é
// uma data de verdade ("AAAA-MM-DD") e o link do artigo é URL absoluta (o blog fica fora do site).
const ImagemSchema = z.object({
  src: z.string(),
  largura: z.number().positive(),
  altura: z.number().positive(),
  alt: z.string(),
})

const BannerSchema = z.object({
  id: z.string(),
  titulo: z.string(),
  texto: z.string(),
  chamada: z.string(),
  href: z.string().nullable(),
  imagens: z.object({ computador: ImagemSchema, celular: ImagemSchema }),
})

const DestaqueSchema = z.object({
  icone: z.string(),
  titulo: z.string(),
  texto: z.string(),
})

const OpcaoDeEntregaSchema = z.object({
  titulo: z.string(),
  texto: z.string(),
})

const ArtigoDoBlogSchema = z.object({
  titulo: z.string(),
  resumo: z.string(),
  categoria: z.string(),
  data: z.iso.date(),
  // T-1624: o artigo do blog é uma página do site (`/blog/<slug>`); URL http(s) continua aceita.
  href: z.union([z.string().regex(/^\/(?!\/)/), z.url({ protocol: /^https?$/ })]),
  imagem: ImagemSchema,
})

const TextoDeApoioSchema = z.object({
  titulo: z.string(),
  html: z.string(),
})

const ItemDeFaqSchema = z.object({
  pergunta: z.string(),
  respostaHtml: z.string(),
})

const SeoSchema = z.object({
  titulo: z.string(),
  descricao: z.string(),
})

export const PaginaInicialSchema = z.object({
  banners: z.array(BannerSchema).max(3),
  beneficios: z.array(DestaqueSchema),
  entrega: z.array(OpcaoDeEntregaSchema),
  seguranca: z.array(DestaqueSchema),
  blog: z.array(ArtigoDoBlogSchema),
  textoApoio: TextoDeApoioSchema,
  faq: z.array(ItemDeFaqSchema),
  seo: SeoSchema,
})

export type PaginaInicialDTO = z.infer<typeof PaginaInicialSchema>
