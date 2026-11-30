import { z } from 'zod'

// T-0505 · REQ-05-13 (docs/api/openapi.yaml, contrato em proposta na parte de veículos): sem
// `.strict()` de propósito — campo desconhecido é ignorado, não rejeitado.
export const OpcoesDeMedidaSchema = z.object({
  larguras: z.array(z.number()),
  alturasPorLargura: z.record(z.string(), z.array(z.number())),
  arosPorMedida: z.record(z.string(), z.array(z.string())),
  aros: z.array(z.string()),
})

export type OpcoesDeMedidaDTO = z.infer<typeof OpcoesDeMedidaSchema>

const MedidaDoVeiculoSchema = z.object({
  largura: z.number(),
  altura: z.number(),
  aro: z.string(),
  rotulo: z.string(),
})

const VersaoDeVeiculoSchema = z.object({
  versao: z.string(),
  ano: z.string(),
  medidas: z.array(MedidaDoVeiculoSchema),
})

export const OpcoesDeVeiculoSchema = z.object({
  fabricantes: z.array(z.string()),
  modelos: z.array(z.string()).optional(),
  versoes: z.array(VersaoDeVeiculoSchema).optional(),
  aviso: z.string(),
  ilustrativo: z.boolean(),
})

export type OpcoesDeVeiculoDTO = z.infer<typeof OpcoesDeVeiculoSchema>
