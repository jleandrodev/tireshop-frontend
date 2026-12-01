// API pública do contexto "entrega" (ADR 0002): o único caminho de import permitido de fora desta
// layer (tests/infra/arquitetura.spec.ts reprova import de caminho interno).
export * from './domain/cep'
export * from './domain/prazo-entrega'
export * from './domain/simulacao-de-frete'
export * from './domain/portas'
export * from './application/simular-frete'
export * from './application/__falsos__/frete-gateway-falso'
export * from './adapters/http/frete.schema'
export * from './adapters/http/frete.mapper'
export * from './adapters/http/http-frete-gateway'
export * from './ui/composables/use-entrega'
