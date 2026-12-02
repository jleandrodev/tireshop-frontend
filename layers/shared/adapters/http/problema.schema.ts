import { z } from 'zod'

// T-1311 · REQ-13-12 (ADR 0004, ADR 0010; docs/api/openapi.yaml, Problema): o corpo de erro
// `application/problem+json` (RFC 9457) que toda operação pode devolver (404, 422 e o `default`).
// Sem `.strict()` de propósito — campo desconhecido é ignorado, como nos demais schemas. O cliente
// HTTP (layers/shared/http/cliente-http.ts) ainda lê `title` e `erros` sem validar; este schema é
// a metade Zod do teste de contrato (tests/contract/adaptadores.spec.ts).
export const ProblemaSchema = z.object({
  type: z.string(),
  title: z.string(),
  status: z.number().int(),
  detail: z.string().optional(),
  instance: z.string().optional(),
  erros: z.array(z.object({ campo: z.string(), mensagem: z.string() })).optional(),
})

export type ProblemaDTO = z.infer<typeof ProblemaSchema>
