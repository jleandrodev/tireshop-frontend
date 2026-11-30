import { computed, ref, watch, type ComputedRef, type Ref } from 'vue'
import type { SelecaoDeBusca } from '../../application/resolver-busca'
import type { OpcoesDeMedida } from '../../domain/opcoes-de-medida'

// T-0510 · REQ-05-09: a cascata largura → altura → aro de `PainelPorMedida` (T-0508) e
// `FiltroPneusCompacto` (T-0510) é a MESMA regra — só o template muda (rótulo visível vs.
// só-leitor-de-tela, ids e classes diferentes). Extraída aqui pra nenhum dos dois duplicá-la
// ("Pronto quando" da T-0510: "reutiliza o PainelPorMedida, ou a mesma lógica de cascata, sem
// duplicar regra"). `opcoes` chega como getter (não um valor direto) pra reagir a troca de prop
// no componente que chama.
export function useCascataDeMedida(
  opcoes: () => OpcoesDeMedida | null,
  inicial?: { largura?: number; altura?: number; aro?: string },
): {
  largura: Ref<string>
  altura: Ref<string>
  aro: Ref<string>
  alturas: ComputedRef<readonly number[]>
  aros: ComputedRef<readonly string[]>
  larguraTravada: ComputedRef<boolean>
  alturaTravada: ComputedRef<boolean>
  aroTravada: ComputedRef<boolean>
  selecaoAtual: () => SelecaoDeBusca | undefined
} {
  const largura = ref(inicial?.largura !== undefined ? String(inicial.largura) : '')
  const altura = ref(inicial?.altura !== undefined ? String(inicial.altura) : '')
  const aro = ref(inicial?.aro ?? '')

  watch(largura, () => {
    altura.value = ''
    aro.value = ''
  })
  watch(altura, () => {
    aro.value = ''
  })

  const alturas = computed(() =>
    largura.value !== '' ? (opcoes()?.alturasDe(Number(largura.value)) ?? []) : [],
  )
  const aros = computed(() =>
    largura.value !== '' && altura.value !== ''
      ? (opcoes()?.arosDe(Number(largura.value), Number(altura.value)) ?? [])
      : [],
  )

  const larguraTravada = computed(() => !opcoes())
  const alturaTravada = computed(() => !opcoes() || largura.value === '')
  const aroTravada = computed(() => !opcoes() || altura.value === '')

  function selecaoAtual(): SelecaoDeBusca | undefined {
    if (largura.value === '' || altura.value === '' || aro.value === '') return undefined
    return { largura: Number(largura.value), altura: Number(altura.value), aro: aro.value }
  }

  return {
    largura,
    altura,
    aro,
    alturas,
    aros,
    larguraTravada,
    alturaTravada,
    aroTravada,
    selecaoAtual,
  }
}
