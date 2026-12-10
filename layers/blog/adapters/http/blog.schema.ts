import { z } from 'zod'

// T-1609 · REQ-16-01, REQ-16-05 (docs/api/endpoints/blog.md, ADR 0004): o contrato de `/blog/**`,
// PROPOSTA ao backend. Os blocos do corpo e os produtos citados são validados no mapper, pelos
// leitores que Conteúdo e Catálogo publicam.
const ImagemDoBlogSchema = z.object({
  src: z.string(),
  largura: z.number().positive(),
  altura: z.number().positive(),
  alt: z.string(),
})

const SeoDoBlogSchema = z.object({ titulo: z.string(), descricao: z.string() })

const SlugDoBlogSchema = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)

// T-2003 · REQ-20-03: `total` é proposta (P4): a contagem ao lado da categoria na barra lateral.
export const CategoriaResumidaSchema = z.object({
  slug: SlugDoBlogSchema,
  nome: z.string(),
  total: z.number().int().min(0).optional(),
})

export const AutorResumoSchema = z.object({
  slug: SlugDoBlogSchema,
  nome: z.string(),
  tipo: z.enum(['pessoa', 'organizacao']),
  foto: ImagemDoBlogSchema.nullable(),
})

export const AutorSchema = AutorResumoSchema.extend({
  credencial: z.string().nullable(),
  bio: z.string().nullable(),
  totalDeArtigos: z.number().int().min(0),
})

export const ArtigoResumoSchema = z.object({
  slug: SlugDoBlogSchema,
  titulo: z.string(),
  resumo: z.string(),
  categoria: CategoriaResumidaSchema,
  autor: AutorResumoSchema,
  publicadoEm: z.iso.date(),
  imagem: ImagemDoBlogSchema,
})

export const PaginaDeArtigosSchema = z.object({
  itens: z.array(ArtigoResumoSchema),
  pagina: z.number().int().min(1),
  porPagina: z.number().int().min(1),
  total: z.number().int().min(0),
  totalPaginas: z.number().int().min(0),
})

export const ArtigoSchema = ArtigoResumoSchema.extend({
  autor: AutorSchema,
  linhaDeApoio: z.string().nullable(),
  /** T-1801 · REQ-18-01: texto simples, 2 a 3 frases; `null` quando a liveSEO ainda não escreveu. */
  resumoDoTexto: z.string().nullable(),
  atualizadoEm: z.iso.date(),
  blocos: z.array(z.unknown()),
  produtosRelacionados: z.array(z.unknown()),
  relacionados: z.array(ArtigoResumoSchema),
  seo: SeoDoBlogSchema,
})

export const PaginaDoBlogSchema = z.object({
  titulo: z.string(),
  introducaoHtml: z.string(),
  destaque: ArtigoResumoSchema.nullable(),
  maisLidos: z.array(ArtigoResumoSchema),
  categorias: z.array(CategoriaResumidaSchema),
  autores: z.array(AutorResumoSchema),
  seo: SeoDoBlogSchema,
})

export const CategoriasDoBlogSchema = z.object({ itens: z.array(CategoriaResumidaSchema) })

export const CategoriaDoBlogSchema = CategoriaResumidaSchema.extend({
  introducaoHtml: z.string(),
  seo: SeoDoBlogSchema,
})

export const AutoresSchema = z.object({ itens: z.array(AutorSchema) })

const AvaliacaoSchema = z.object({
  id: z.string(),
  nome: z.string(),
  nota: z.number().int().min(1).max(5),
  comentario: z.string().nullable(),
  publicadoEm: z.iso.date(),
})

export const AvaliacoesDoArtigoSchema = z.object({
  resumo: z.object({
    media: z.number().min(1).max(5).nullable(),
    total: z.number().int().min(0),
    totalComentarios: z.number().int().min(0),
  }),
  itens: z.array(AvaliacaoSchema),
  pagina: z.number().int().min(1),
  porPagina: z.number().int().min(1),
  total: z.number().int().min(0),
  totalPaginas: z.number().int().min(0),
  ilustrativo: z.boolean(),
})

export const EnvioDeAvaliacaoSchema = z.object({
  nome: z.string().min(2).max(60),
  email: z.email(),
  nota: z.number().int().min(1).max(5),
  comentario: z.string().max(1500).nullable(),
  /** T-1802 · REQ-18-05: campo-isca, sempre vazio; o backend descarta quem o preencher. */
  website: z.string().max(200),
  /** T-1802: quando o formulário apareceu; o backend recusa envio com menos de 3 s. */
  renderizadoEm: z.iso.datetime(),
})

export const ConfirmacaoDaAvaliacaoSchema = z.object({ mensagem: z.string() })

export const SitemapDoBlogSchema = z.object({
  itens: z.array(
    z.object({
      tipo: z.enum(['artigo', 'categoria', 'autor']),
      slug: SlugDoBlogSchema,
      atualizadoEm: z.iso.date(),
    }),
  ),
})

export type ArtigoResumoDTO = z.infer<typeof ArtigoResumoSchema>
export type AutorResumoDTO = z.infer<typeof AutorResumoSchema>
export type AutorDTO = z.infer<typeof AutorSchema>
export type ArtigoDTO = z.infer<typeof ArtigoSchema>
export type PaginaDeArtigosDTO = z.infer<typeof PaginaDeArtigosSchema>
export type PaginaDoBlogDTO = z.infer<typeof PaginaDoBlogSchema>
export type CategoriaDoBlogDTO = z.infer<typeof CategoriaDoBlogSchema>
export type CategoriaResumidaDTO = z.infer<typeof CategoriaResumidaSchema>
