import { computed, ref, type ComputedRef } from 'vue'
import { useMedicao } from '#layers/shared'
import { interpretarMedida } from '../../domain/interpretar-medida'
import type { OpcoesDeMedida } from '../../domain/opcoes-de-medida'
import type { FiltroDeVeiculo, OpcoesDeVeiculo } from '../../domain/opcoes-de-veiculo'
import type { ErroDeCatalogo } from '../../domain/portas'
import type { SelecaoDeBusca } from '../../application/resolver-busca'
import { useCatalogo } from './use-catalogo'

// T-0507 · REQ-05-08, REQ-05-12, REQ-05-13: a chave do `useAsyncData` das opções de medida é
// FIXA (não derivada de critério, diferente de `useListagem`/T-0315) — de propósito, pra duas
// montagens na mesma página (filtro completo e compacto) compartilharem a mesma busca em vez de
// pedir duas vezes. `lazy: true` por padrão: o filtro aparece em várias páginas (não só a de
// categoria), e não pode travar o Suspense da página inteira — os campos ficam travados com o
// exemplo (REQ-05-12) enquanto a busca ainda está no ar. `dedupe: 'defer'`: o padrão do Nuxt
// (`'cancel'`) cancela a busca em andamento e começa outra quando a mesma chave é pedida de
// novo — `'defer'` é o que faz as duas montagens aproveitarem a busca já em voo, em vez de
// disparar duas.
// T-0512 · REQ-05-08, REQ-05-09: `{ lazy: false }` é pra quem chama primeiro (layout ou página —
// quem monta primeiro "ganha" a chave fixa, Nuxt ignora o `lazy` de quem chega depois) precisar
// que a busca trave o Suspense (a página da categoria precisa das opções já resolvidas no HTML
// do servidor, pra mostrar a medida pré-selecionada de verdade — não só o `v-model` sem a
// `<option>` correspondente).
const CHAVE_OPCOES_DE_MEDIDA = 'busca-medidas'

export type EstadoDaBuscaDeMedida = 'carregando' | 'sucesso' | 'erro'
export type EstadoDosVeiculos = 'ocioso' | 'carregando' | 'sucesso' | 'erro'

type DadosDeMedida = { opcoes: OpcoesDeMedida | null; erro: ErroDeCatalogo | null }

export function useBuscaPneu(config?: { lazy?: boolean }): {
  opcoes: ComputedRef<OpcoesDeMedida | null>
  estado: ComputedRef<EstadoDaBuscaDeMedida>
  tentarDeNovo: () => Promise<void>
  buscar: (selecao: SelecaoDeBusca) => string | undefined
  buscarPorTexto: (texto: string) => string | undefined
  veiculos: ComputedRef<OpcoesDeVeiculo | null>
  estadoDeVeiculos: ComputedRef<EstadoDosVeiculos>
  carregarVeiculos: (filtro?: FiltroDeVeiculo) => Promise<void>
} {
  const { listarOpcoesDeMedida, listarVeiculos, resolverBusca } = useCatalogo()

  const { data, refresh } = useAsyncData<DadosDeMedida>(
    CHAVE_OPCOES_DE_MEDIDA,
    async () => {
      const resultado = await listarOpcoesDeMedida()
      return resultado.ok
        ? { opcoes: resultado.valor, erro: null }
        : { opcoes: null, erro: resultado.erro }
    },
    { lazy: config?.lazy ?? true, dedupe: 'defer' },
  )

  const medidor = useMedicao()
  const veiculos = ref<OpcoesDeVeiculo | null>(null)
  const estadoDeVeiculos = ref<EstadoDosVeiculos>('ocioso')

  function buscar(selecao: SelecaoDeBusca): string | undefined {
    const resultado = resolverBusca(selecao, data.value?.opcoes ?? undefined)
    if (!resultado.ok) return resultado.erro.motivo
    // T-1709: o termo é montado das opções escolhidas, nunca do texto digitado.
    const termo = [selecao.largura, selecao.altura, selecao.aro].filter(Boolean).join(' ')
    medidor.registrar({ nome: 'search', search_term: termo })
    void navigateTo(resultado.valor)
    return undefined
  }

  return {
    opcoes: computed(() => data.value?.opcoes ?? null),
    estado: computed(() => {
      if (data.value?.erro) return 'erro'
      return data.value?.opcoes ? 'sucesso' : 'carregando'
    }),
    tentarDeNovo: async () => {
      await refresh()
    },
    buscar,
    buscarPorTexto: (texto) => {
      const medida = interpretarMedida(texto)
      if (!medida.ok) return medida.erro.motivo
      return buscar({
        largura: medida.valor.largura,
        altura: medida.valor.altura,
        aro: medida.valor.aro,
      })
    },
    veiculos: computed(() => veiculos.value),
    estadoDeVeiculos: computed(() => estadoDeVeiculos.value),
    carregarVeiculos: async (filtro) => {
      estadoDeVeiculos.value = 'carregando'
      const resultado = await listarVeiculos(filtro)
      if (resultado.ok) {
        veiculos.value = resultado.valor
        estadoDeVeiculos.value = 'sucesso'
      } else {
        estadoDeVeiculos.value = 'erro'
      }
    },
  }
}
