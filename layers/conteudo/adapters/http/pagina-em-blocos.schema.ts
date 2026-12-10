import { z } from 'zod'
import { BlocoDeTextoSchema, ImagemSchema } from './bloco-de-texto.schema'

// T-2102 · REQ-21-02, REQ-21-04 (docs/api/openapi.yaml, PaginaEmBlocos e BlocoDaPagina; ADR 0004):
// o contrato de `GET /paginas/{slug}`, proposta P5 ao backend. Sem `.strict()`: campo a mais é
// ignorado. A página valida inteira, mas `blocos` chega como lista de qualquer coisa: cada bloco
// passa por `BlocoDaPaginaSchema` no mapper, um a um, e o que não valida (tipo novo, que o
// frontend ainda não conhece, ou bloco fora do formato) é descartado sem derrubar a página.

const BannerSchema = z.object({
  id: z.string(),
  titulo: z.string(),
  texto: z.string(),
  chamada: z.string(),
  href: z.string().nullable(),
  imagens: z.object({ computador: ImagemSchema, celular: ImagemSchema }),
})

const DestaqueSchema = z.object({ icone: z.string(), titulo: z.string(), texto: z.string() })

const ItemDeFaqSchema = z.object({ pergunta: z.string(), respostaHtml: z.string() })

const VideoSchema = z.object({
  id: z.string(),
  provedor: z.literal('youtube'),
  titulo: z.string(),
  canal: z.string().nullable(),
  capa: ImagemSchema,
})

export const BlocoDaPaginaSchema = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('banner'), banners: z.array(BannerSchema).min(1).max(3) }),
  z.object({
    tipo: z.literal('abertura'),
    blocos: z.array(BlocoDeTextoSchema),
    video: VideoSchema.nullable(),
  }),
  z.object({ tipo: z.literal('beneficios'), titulo: z.string(), itens: z.array(DestaqueSchema) }),
  z.object({ tipo: z.literal('busca') }),
  z.object({
    tipo: z.literal('vitrine'),
    titulo: z.string(),
    texto: z.string().nullable(),
    categoria: z.string().min(1),
    link: z.object({ rotulo: z.string(), href: z.string() }).nullable(),
  }),
  z.object({ tipo: z.literal('marcas') }),
  z.object({ tipo: z.literal('lojas') }),
  z.object({ tipo: z.literal('avaliacoes') }),
  z.object({ tipo: z.literal('texto'), titulo: z.string(), blocos: z.array(BlocoDeTextoSchema) }),
  z.object({
    tipo: z.literal('textoDeApoio'),
    titulo: z.string(),
    html: z.string(),
    imagem: ImagemSchema.nullable(),
  }),
  z.object({ tipo: z.literal('perguntas'), titulo: z.string(), itens: z.array(ItemDeFaqSchema) }),
  z.object({ tipo: z.literal('contato'), titulo: z.string(), html: z.string() }),
])

export type BlocoDaPaginaDTO = z.infer<typeof BlocoDaPaginaSchema>

export const PaginaEmBlocosSchema = z.object({
  slug: z.string(),
  titulo: z.string().min(1),
  seo: z.object({ titulo: z.string(), descricao: z.string() }),
  indexavel: z.boolean(),
  blocos: z.array(z.object({ tipo: z.string() }).loose()),
})

export type PaginaEmBlocosDTO = z.infer<typeof PaginaEmBlocosSchema>
