import { z } from 'zod'

// T-1439..T-1442 · REQ-14-09..REQ-14-12 (ADR 0004, ADR 0015; docs/api/openapi.yaml, Conta):
// contrato PROPOSTO ao time de backend. Sem `.strict()` de propósito — campo desconhecido é
// ignorado, como nos demais schemas.
const DinheiroSchema = z.object({ centavos: z.number().int(), moeda: z.literal('BRL') })

const ImagemSchema = z.object({
  src: z.string(),
  largura: z.number().int(),
  altura: z.number().int(),
  alt: z.string(),
})

const DataSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

const ClienteSchema = z.object({ nome: z.string(), email: z.string() })

export const CredenciaisSchema = z.object({ email: z.string(), senha: z.string() })

export const SessaoSchema = z.object({ cliente: ClienteSchema.nullable() })

export const CadastroSchema = z.object({
  nome: z.string(),
  email: z.string(),
  cpf: z.string().regex(/^\d{11}$/),
  telefone: z.string().regex(/^\d{10,11}$/),
  senha: z.string().min(8),
})

export const RecuperarSenhaSchema = z.object({ email: z.string() })

export const ConfirmacaoDaContaSchema = z.object({ mensagem: z.string() })

export const PerfilSchema = z.object({
  nome: z.string(),
  email: z.string(),
  cpfMascarado: z.string(),
  telefone: z.string(),
})

export const AtualizacaoDePerfilSchema = z.object({
  nome: z.string(),
  email: z.string(),
  telefone: z.string().regex(/^\d{10,11}$/),
})

export const TrocaDeSenhaSchema = z.object({
  senhaAtual: z.string(),
  novaSenha: z.string().min(8),
})

const SituacaoSchema = z.enum([
  'aguardando_pagamento',
  'em_separacao',
  'em_transporte',
  'entregue',
  'cancelado',
])

const ItemDoPedidoSchema = z.object({
  produtoId: z.string(),
  slug: z.string().nullable(),
  nome: z.string(),
  medida: z.string(),
  imagem: ImagemSchema,
  quantidade: z.number().int().min(1),
  subtotal: DinheiroSchema,
})

const DocumentoSchema = z.object({
  tipo: z.enum(['nota_fiscal', 'termo_garantia']),
  url: z.string().nullable(),
})

export const PedidoResumoSchema = z.object({
  numero: z.string(),
  feitoEm: DataSchema,
  situacao: SituacaoSchema,
  total: DinheiroSchema,
  itens: z.array(ItemDoPedidoSchema).min(1),
  previsaoDeEntrega: DataSchema.nullable(),
  entregueEm: DataSchema.nullable(),
  documentos: z.array(DocumentoSchema),
})

export const ListaDePedidosSchema = z.object({ itens: z.array(PedidoResumoSchema) })

export const PedidoSchema = PedidoResumoSchema.extend({
  etapas: z.array(
    z.object({
      titulo: z.string(),
      descricao: z.string(),
      data: DataSchema.nullable(),
      concluida: z.boolean(),
    }),
  ),
  rastreio: z
    .object({ transportadora: z.string(), codigo: z.string(), url: z.string().nullable() })
    .nullable(),
  entrega: z.object({
    tipo: z.enum(['endereco', 'oficina']),
    nome: z.string(),
    linhas: z.array(z.string()),
  }),
  pagamento: z.object({
    forma: z.string(),
    detalhe: z.string(),
    produtos: DinheiroSchema,
    frete: DinheiroSchema,
    desconto: DinheiroSchema,
    total: DinheiroSchema,
  }),
})

export const DadosDoEnderecoSchema = z.object({
  apelido: z.string(),
  destinatario: z.string(),
  cep: z.string().regex(/^\d{8}$/),
  logradouro: z.string(),
  numero: z.string(),
  complemento: z.string().nullable(),
  bairro: z.string(),
  cidade: z.string(),
  uf: z.string().length(2),
  principal: z.boolean(),
})

export const ListaDeEnderecosSchema = z.object({
  itens: z.array(DadosDoEnderecoSchema.extend({ id: z.string() })),
})

export type SessaoDTO = z.infer<typeof SessaoSchema>
export type PedidoResumoDTO = z.infer<typeof PedidoResumoSchema>
export type PedidoDTO = z.infer<typeof PedidoSchema>
export type ListaDeEnderecosDTO = z.infer<typeof ListaDeEnderecosSchema>
