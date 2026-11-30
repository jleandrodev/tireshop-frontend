// API pública do contexto "carrinho" (ADR 0002): o único caminho de import permitido de fora desta
// layer (tests/infra/arquitetura.spec.ts reprova import de caminho interno).
export * from './domain/erros'
export * from './domain/carrinho'
export * from './domain/__fabricas__/carrinho'
export * from './domain/portas'
export * from './application/obter-carrinho'
export * from './application/adicionar-ao-carrinho'
export * from './application/alterar-quantidade'
export * from './application/remover-do-carrinho'
export * from './application/__falsos__/carrinho-repository-falso'
export * from './adapters/http/carrinho.schema'
export * from './adapters/http/carrinho.mapper'
export * from './adapters/http/http-carrinho-repository'
