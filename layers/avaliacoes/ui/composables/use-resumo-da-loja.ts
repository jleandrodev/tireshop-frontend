import { computed, type ComputedRef } from 'vue'
import type { ResumoAvaliacoes } from '../../domain/resumo-avaliacoes'
import type { EstadoDoBloco } from './use-avaliacoes-do-produto'
import { useAvaliacoes } from './use-avaliacoes'

// T-0710 · REQ-07-02, REQ-07-07: o resumo da loja, para as páginas que usam a faixa "O que dizem
// os clientes" (Home, políticas e hub de lojas, módulos 09, 10 e 12). Só no navegador e sem
// segurar a página, como as avaliações do produto; falha ou loja sem avaliação: a faixa some.
export function useResumoDaLoja(): {
  resumo: ComputedRef<ResumoAvaliacoes | undefined>
  estado: ComputedRef<EstadoDoBloco>
} {
  const { obterResumoDaLoja } = useAvaliacoes()

  const { data } = useAsyncData('avaliacoes:resumo-da-loja', () => obterResumoDaLoja(), {
    server: false,
    lazy: true,
    // T-1434: o rodapé (layout) e a faixa da página dividem a mesma busca.
    dedupe: 'defer',
  })

  const resumo = computed(() => (data.value?.ok ? data.value.valor : undefined))
  return {
    resumo,
    estado: computed<EstadoDoBloco>(() => {
      if (!data.value) return 'carregando'
      if (!data.value.ok) return 'erro'
      return data.value.valor.temAvaliacoes() ? 'sucesso' : 'vazio'
    }),
  }
}
