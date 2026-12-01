// API pública do contexto "relacionamento" (ADR 0002): o único caminho de import permitido de fora desta
// layer (tests/infra/arquitetura.spec.ts reprova import de caminho interno).
export * from './domain/email'
export * from './domain/telefone'
export * from './domain/inscricao-newsletter'
export * from './domain/pedido-aviso'
export * from './domain/portas'
export * from './application/assinar-newsletter'
export * from './application/pedir-aviso'
export * from './application/__falsos__/leads-gateway-falso'
export * from './adapters/http/newsletter.schema'
export * from './adapters/http/avise-me.schema'
export * from './adapters/http/http-leads-gateway'
export * from './ui/composables/use-relacionamento'
