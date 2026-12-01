import { z } from 'zod'
import {
  ImagemSchema,
  ItemDeFaqSchema,
  LojaResumoSchema,
  SeoSchema,
  TextoDeApoioSchema,
} from './loja-resumo.schema'

// T-1209 · REQ-12-14, REQ-12-25 (docs/api/openapi.yaml, Loja = LojaResumo + o resto da página).
// `vitrine` fica como `z.unknown()` por item: quem valida e lê o produto é `lerProdutoResumo`, do
// Catálogo, no mapper (mesmo padrão do Carrinho, T-0604) — este schema não duplica o
// `ProdutoResumoSchema`. O destino do banner exige a `url` quando o tipo é `url`.
const DestinoDoBannerSchema = z
  .object({
    tipo: z.enum(['mapa', 'whatsapp', 'orcamento', 'url']),
    url: z.string().nullable(),
  })
  .superRefine((destino, contexto) => {
    if (destino.tipo === 'url' && !destino.url) {
      contexto.addIssue({
        code: 'custom',
        path: ['url'],
        message: 'o destino do tipo "url" precisa da url',
      })
    }
  })

const BannerSchema = z.object({
  imagem: ImagemSchema,
  imagemCelular: ImagemSchema.nullable(),
  destino: DestinoDoBannerSchema,
})

const ServicoSchema = z.object({
  nome: z.string(),
  texto: z.string().nullable(),
  foto: ImagemSchema.nullable(),
})

const GrupoDeMarcasSchema = z.object({
  grupo: z.enum(['pneus', 'freios', 'suspensao', 'filtros', 'oleo', 'outras']),
  rotulo: z.string(),
  itens: z.array(z.object({ nome: z.string(), logo: ImagemSchema })),
})

const DestaqueSchema = z.object({
  icone: z.string(),
  titulo: z.string(),
  texto: z.string(),
})

export const LojaSchema = LojaResumoSchema.extend({
  cnpj: z.string().nullable(),
  apresentacao: z.string(),
  orcamentoUrl: z.string(),
  instagram: z.string().nullable(),
  facebook: z.string().nullable(),
  banners: z.array(BannerSchema),
  vitrine: z.array(z.unknown()),
  servicos: z.array(ServicoSchema),
  marcas: z.array(GrupoDeMarcasSchema),
  mapa: z.object({ link: z.string(), embed: z.string() }),
  condicoes: z.array(DestaqueSchema),
  textoApoio: TextoDeApoioSchema.nullable(),
  faq: z.array(ItemDeFaqSchema),
  seo: SeoSchema,
  ilustrativo: z.object({ vitrine: z.boolean() }),
})

export type LojaDTO = z.infer<typeof LojaSchema>
