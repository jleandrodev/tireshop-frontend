import { computed, type ComputedRef } from 'vue'
import type { ErroDeLojas, LojaNaoEncontrada } from '../../domain/erros'
import type { Loja } from '../../domain/loja'
import { reaproveitarDaPagina } from './reaproveitar-da-pagina'
import { useLojas } from './use-lojas'

// T-1226 · REQ-12-08, REQ-12-23: a loja da rota `/lojas/<slug>`, buscada no servidor com a chave
// `loja:<slug>`. O layout `loja` (cabeçalho, rodapé e botão flutuante) e a página leem o mesmo
// dado — um pedido só (`reaproveitarDaPagina`, como `useLojasDoSite`). A página de loja nunca
// chama `GET /navegacao` nem `GET /lojas`: tudo vem de `GET /lojas/{slug}`.
export type DadosDaLojaDaRota = {
  loja: Loja | null
  erro: LojaNaoEncontrada | ErroDeLojas | null
}

export function useLojaDaRota(): {
  loja: ComputedRef<Loja | null>
  naoEncontrada: ComputedRef<boolean>
  erro: ComputedRef<ErroDeLojas | null>
  recarregar: () => Promise<void>
  pronto: Promise<unknown>
} {
  const { obterLoja } = useLojas()
  const slug = String(useRoute().params.slug ?? '')

  const busca = useAsyncData<DadosDaLojaDaRota>(
    `loja:${slug}`,
    async () => {
      const resultado = await obterLoja(slug)
      return resultado.ok
        ? { loja: resultado.valor, erro: null }
        : { loja: null, erro: resultado.erro }
    },
    { dedupe: 'defer', getCachedData: reaproveitarDaPagina },
  )

  return {
    loja: computed(() => busca.data.value?.loja ?? null),
    naoEncontrada: computed(() => busca.data.value?.erro?.tipo === 'LojaNaoEncontrada'),
    erro: computed(() => {
      const erro = busca.data.value?.erro
      return erro && erro.tipo !== 'LojaNaoEncontrada' ? erro : null
    }),
    recarregar: () => busca.refresh(),
    pronto: busca,
  }
}
