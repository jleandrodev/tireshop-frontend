import { z } from 'zod'

// T-1005 · REQ-10-04, REQ-10-13 (docs/api/openapi.yaml, BlocoDeTexto; ADR 0004): os blocos do
// corpo editorial, união discriminada por `tipo`. Tipo desconhecido é recusado (com o caminho do
// bloco) — ver Pendências do módulo 10. O HTML é validado no mapper, pela lista branca de
// `HtmlSeguro`; aqui só a forma. O tipo `video` entra na T-1104 (Sobre nós).
const ItemDeFaqSchema = z.object({
  pergunta: z.string(),
  respostaHtml: z.string(),
})

export const BlocoDeTextoSchema = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('paragrafo'), html: z.string() }),
  z.object({
    tipo: z.literal('titulo'),
    nivel: z.union([z.literal(2), z.literal(3)]),
    texto: z.string(),
  }),
  z.object({ tipo: z.literal('lista'), itens: z.array(z.string()) }),
  z.object({ tipo: z.literal('passos'), itens: z.array(z.string()) }),
  z.object({ tipo: z.literal('aviso'), html: z.string() }),
  z.object({ tipo: z.literal('faq'), itens: z.array(ItemDeFaqSchema) }),
])

export type BlocoDeTextoDTO = z.infer<typeof BlocoDeTextoSchema>
