// T-1612: os pneus citados num artigo saem da mesma base de produtos do catálogo do mock.
import { lerFixtureJson } from './mock'
import type { ProdutoDaBaseDoBlog } from './mock-blog'

export function lerProdutosBaseDoBlog(): Promise<readonly ProdutoDaBaseDoBlog[]> {
  return lerFixtureJson('_base/produtos') as Promise<readonly ProdutoDaBaseDoBlog[]>
}
