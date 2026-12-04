import { computed, shallowRef, type ComputedRef, type Ref } from 'vue'
import type { AvaliacaoDoArtigo, AvaliacoesDoArtigo } from '../../domain/avaliacao-do-artigo'
import { useEnvioDeAvaliacao } from './use-blog'

// T-1618 · REQ-16-05 (ADR 0007): a primeira página das avaliações vem no HTML do servidor (é o que
// o dado estruturado descreve); "Ver mais" acumula as seguintes em estado local. A falha aqui não
// derruba o artigo.
export type EstadoDasAvaliacoes = 'carregando' | 'sucesso' | 'vazio' | 'erro'

export function useAvaliacoesDoArtigo(slug: string): {
  primeira: ComputedRef<AvaliacoesDoArtigo | null>
  itens: ComputedRef<readonly AvaliacaoDoArtigo[]>
  restantes: ComputedRef<number>
  estado: ComputedRef<EstadoDasAvaliacoes>
  carregandoMais: Ref<boolean>
  erroAoCarregarMais: Ref<boolean>
  verMais: () => Promise<void>
  tentarDeNovo: () => void
  pronto: Promise<void>
} {
  const { listarAvaliacoes } = useEnvioDeAvaliacao()
  const busca = useAsyncData(`blog:avaliacoes:${slug}`, async () => {
    const resultado = await listarAvaliacoes(slug, 1)
    return { avaliacoes: resultado.ok ? resultado.valor : null }
  })

  const seguintes = shallowRef<readonly AvaliacaoDoArtigo[]>([])
  const ultimaPagina = shallowRef(1)
  const carregandoMais = shallowRef(false)
  const erroAoCarregarMais = shallowRef(false)

  const primeira = computed(() => busca.data.value?.avaliacoes ?? null)
  const itens = computed(() => [...(primeira.value?.itens ?? []), ...seguintes.value])
  const restantes = computed(() => Math.max(0, (primeira.value?.total ?? 0) - itens.value.length))

  async function verMais(): Promise<void> {
    if (carregandoMais.value || restantes.value === 0) return
    carregandoMais.value = true
    erroAoCarregarMais.value = false
    const resultado = await listarAvaliacoes(slug, ultimaPagina.value + 1)
    if (resultado.ok) {
      seguintes.value = [...seguintes.value, ...resultado.valor.itens]
      ultimaPagina.value += 1
    } else {
      erroAoCarregarMais.value = true
    }
    carregandoMais.value = false
  }

  return {
    primeira,
    itens,
    restantes,
    estado: computed(() => {
      if (busca.pending.value) return 'carregando'
      if (!primeira.value) return 'erro'
      return primeira.value.total > 0 ? 'sucesso' : 'vazio'
    }),
    carregandoMais,
    erroAoCarregarMais,
    verMais,
    tentarDeNovo: () => void busca.refresh(),
    pronto: busca.then(() => undefined),
  }
}
