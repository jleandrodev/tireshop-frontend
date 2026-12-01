import { falha, ok, type Result } from '#layers/shared'
import { lojaNaoEncontrada, type ErroDeLojas, type LojaNaoEncontrada } from '../../domain/erros'
import type { HubDeLojas } from '../../domain/hub-de-lojas'
import type { Loja } from '../../domain/loja'
import type { LojaRepository } from '../../domain/portas'
import { umaLoja, umHubDeLojas } from '../../domain/__fabricas__/loja'

// T-1205 (docs/testing.md, "Portas falsas"): em memória. Por padrão responde como o mock: o hub
// com as 5 lojas e a loja de Curitiba; outro slug é `LojaNaoEncontrada`. Guarda as chamadas; as
// falhas programadas valem para todas as chamadas daquele método até `programarFalha` de novo.
type Metodo = 'listar' | 'obter'

export type ChamadaDeLojas =
  { readonly metodo: 'listar' } | { readonly metodo: 'obter'; readonly slug: string }

export type LojaRepositoryFalso = LojaRepository & {
  programarHub: (hub: HubDeLojas) => void
  programarLoja: (loja: Loja) => void
  programarFalha: (metodo: Metodo, erro: ErroDeLojas) => void
  readonly chamadas: ChamadaDeLojas[]
}

export function criarLojaRepositoryFalso(): LojaRepositoryFalso {
  let hub = umHubDeLojas()
  const lojas = new Map<string, Loja>([['curitiba', umaLoja()]])
  const falhas = new Map<Metodo, ErroDeLojas>()
  const chamadas: ChamadaDeLojas[] = []

  return {
    chamadas,
    programarHub: (novo) => {
      hub = novo
    },
    programarLoja: (loja) => {
      lojas.set(loja.slug, loja)
    },
    programarFalha: (metodo, erro) => {
      falhas.set(metodo, erro)
    },
    listar: async (): Promise<Result<HubDeLojas, ErroDeLojas>> => {
      chamadas.push({ metodo: 'listar' })
      const erro = falhas.get('listar')
      return erro ? falha(erro) : ok(hub)
    },
    obter: async (slug): Promise<Result<Loja, LojaNaoEncontrada | ErroDeLojas>> => {
      chamadas.push({ metodo: 'obter', slug: slug.valor })
      const erro = falhas.get('obter')
      if (erro) return falha(erro)
      const loja = lojas.get(slug.valor)
      return loja ? ok(loja) : falha(lojaNaoEncontrada(slug.valor))
    },
  }
}
