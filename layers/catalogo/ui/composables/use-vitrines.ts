import { computed, type ComputedRef } from 'vue'
import type { ErroDeCatalogo } from '../../domain/portas'
import type { ProdutoResumo } from '../../domain/produto-resumo'
import type { EstadoDasOfertas } from './use-ofertas'
import { useCatalogo } from './use-catalogo'

// T-2107 · REQ-21-07 (RNF-06): as vitrines de uma landing page, uma por categoria, como as
// "Ofertas da semana" da Home (T-0906): só no navegador (`server: false`) e sem segurar a página
// (`lazy`), com os esqueletos no HTML do servidor. Uma chamada por categoria, em paralelo; a falha
// de uma vitrine não derruba as outras (cada uma tem o seu estado e o seu "Tentar de novo"). As
// categorias chegam por função: se mudarem (a página carregou depois de um "Tentar de novo"), a
// busca é refeita.
export type VitrineDaCategoria = {
  readonly estado: EstadoDasOfertas
  readonly itens: readonly ProdutoResumo[]
  readonly erro: ErroDeCatalogo | null
}

type Dados = Record<string, { itens: readonly ProdutoResumo[]; erro: ErroDeCatalogo | null }>

const CARREGANDO: VitrineDaCategoria = { estado: 'carregando', itens: [], erro: null }

export function useVitrines(
  chave: string,
  fonte: () => readonly string[],
): {
  vitrines: ComputedRef<Readonly<Record<string, VitrineDaCategoria>>>
  daCategoria: (categoria: string) => VitrineDaCategoria
  tentarDeNovo: () => Promise<void>
} {
  const { listarVitrineDaCategoria } = useCatalogo()
  const categoriasAtuais = computed(() => [...fonte()])

  const { data, status, refresh } = useAsyncData<Dados>(
    `vitrines:${chave}`,
    async () => {
      const resultados = await Promise.all(
        categoriasAtuais.value.map(async (categoria) => {
          const resultado = await listarVitrineDaCategoria(categoria)
          const dados = resultado.ok
            ? { itens: resultado.valor, erro: null }
            : { itens: [], erro: resultado.erro }
          return [categoria, dados] as const
        }),
      )
      return Object.fromEntries(resultados)
    },
    { server: false, lazy: true, watch: [categoriasAtuais] },
  )

  const vitrines = computed<Readonly<Record<string, VitrineDaCategoria>>>(() => {
    const categorias = categoriasAtuais.value
    if (!data.value || status.value === 'pending') {
      return Object.fromEntries(categorias.map((categoria) => [categoria, CARREGANDO]))
    }
    const dados = data.value
    return Object.fromEntries(
      categorias.map((categoria): [string, VitrineDaCategoria] => {
        const vitrine = dados[categoria]
        if (!vitrine) return [categoria, CARREGANDO]
        if (vitrine.erro) return [categoria, { estado: 'erro', itens: [], erro: vitrine.erro }]
        return [
          categoria,
          { estado: vitrine.itens.length ? 'sucesso' : 'vazio', itens: vitrine.itens, erro: null },
        ]
      }),
    )
  })

  return {
    vitrines,
    daCategoria: (categoria) => vitrines.value[categoria] ?? CARREGANDO,
    tentarDeNovo: () => refresh(),
  }
}
