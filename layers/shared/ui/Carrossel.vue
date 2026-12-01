<script setup lang="ts" generic="T">
import { onBeforeUnmount, onMounted, ref } from 'vue'

// T-0111 · REQ-01-12 (RF-17, RNF-02): só anda por ação do usuário — sem `setInterval`, sem prop
// de rotação automática. "Ir para o slide" chama `scrollIntoView` no item, em vez de calcular a
// distância na mão (largura + espaço): o navegador já faz essa conta certa, com scroll-snap.
//
// T-0907/T-0910/T-0911/T-0912 (módulo 09): a Home usa o mesmo carrossel com a marcação do
// protótipo de cada bloco — banner (`div` com slides `role="group"`), lojas (`ol.ts-lojas`), marcas
// (controles no cabeçalho da seção) e blog (`ul.ts-blog`). Por isso: tag e classes do trilho e do
// item, rótulos das setas, atributos por item e o encaixe `controles` (recebe `anterior`,
// `proximo`, `irPara`, o índice atual e se dá para voltar/avançar), que substitui as setas padrão.
// O índice também acompanha a rolagem do trilho (arraste, teclado, roda do mouse), como o
// `site.js` do protótipo — sem isso, o ponto marcado mentiria depois de um arraste.
const props = withDefaults(
  defineProps<{
    slides: readonly T[]
    ariaLabel?: string
    comPontos?: boolean
    rotuloAnterior?: string
    rotuloProximo?: string
    tagTrilho?: 'ul' | 'ol' | 'div'
    classeRaiz?: string
    classeTrilho?: string
    classeItem?: string
    classeControles?: string
    controlesAntes?: boolean
    atributosDoItem?: (indice: number) => Record<string, string>
  }>(),
  {
    ariaLabel: undefined,
    comPontos: false,
    rotuloAnterior: 'Anterior',
    rotuloProximo: 'Próximo',
    tagTrilho: 'ul',
    classeRaiz: 'ts-carrossel',
    classeTrilho: 'ts-carrossel__trilho',
    classeItem: 'ts-carrossel__item',
    classeControles: 'ts-carrossel__controles',
    controlesAntes: false,
    atributosDoItem: undefined,
  },
)

type ControlesDoCarrossel = {
  anterior: () => void
  proximo: () => void
  irPara: (indice: number) => void
  indiceAtual: number
  total: number
  podeVoltar: boolean
  podeAvancar: boolean
}

defineSlots<{
  slide: (props: { slide: T; indice: number }) => unknown
  controles?: (props: ControlesDoCarrossel) => unknown
}>()

const indiceAtual = ref(0)
const noInicio = ref(true)
const noFim = ref(false)
const itensRef = ref<HTMLElement[]>([])
const trilhoRef = ref<HTMLElement | null>(null)

function movimentoReduzido(): boolean {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function irPara(indice: number): void {
  indiceAtual.value = indice
  // Até a rolagem responder (ou se o trilho não rolar), vale a posição pedida.
  noInicio.value = indice === 0
  noFim.value = indice === props.slides.length - 1
  itensRef.value[indice]?.scrollIntoView({
    behavior: movimentoReduzido() ? 'instant' : 'smooth',
    inline: 'start',
    block: 'nearest',
  })
}

function anterior(): void {
  if (indiceAtual.value > 0) irPara(indiceAtual.value - 1)
}

function proximo(): void {
  if (indiceAtual.value < props.slides.length - 1) irPara(indiceAtual.value + 1)
}

function podeVoltar(): boolean {
  return indiceAtual.value > 0 && !noInicio.value
}

function podeAvancar(): boolean {
  return indiceAtual.value < props.slides.length - 1 && !noFim.value
}

// A rolagem de verdade manda: o passo é a largura do primeiro item mais o espaço entre eles.
// Trilho que não rola (a grade do computador) não dispara `scroll`: o estado fica o dos botões.
function sincronizarComARolagem(): void {
  const trilho = trilhoRef.value
  const primeiro = itensRef.value[0]
  if (!trilho || !primeiro) return
  const espaco = parseFloat(getComputedStyle(trilho).columnGap) || 0
  const passo = primeiro.getBoundingClientRect().width + espaco
  if (passo <= 0) return
  const fim = trilho.scrollWidth - trilho.clientWidth - 2
  noInicio.value = trilho.scrollLeft <= 2
  noFim.value = trilho.scrollLeft >= fim
  indiceAtual.value = noFim.value
    ? Math.max(indiceAtual.value, Math.round(trilho.scrollLeft / passo))
    : Math.round(trilho.scrollLeft / passo)
}

let quadro = 0
function aoRolar(): void {
  cancelAnimationFrame(quadro)
  quadro = requestAnimationFrame(sincronizarComARolagem)
}

onMounted(() => {
  trilhoRef.value?.addEventListener('scroll', aoRolar, { passive: true })
})

onBeforeUnmount(() => {
  trilhoRef.value?.removeEventListener('scroll', aoRolar)
  cancelAnimationFrame(quadro)
})
</script>

<template>
  <div v-if="slides.length" :class="classeRaiz">
    <slot
      v-if="controlesAntes"
      name="controles"
      :anterior="anterior"
      :proximo="proximo"
      :ir-para="irPara"
      :indice-atual="indiceAtual"
      :total="slides.length"
      :pode-voltar="podeVoltar()"
      :pode-avancar="podeAvancar()"
    />
    <component
      :is="tagTrilho"
      ref="trilhoRef"
      :class="classeTrilho"
      tabindex="0"
      :aria-label="ariaLabel"
    >
      <component
        :is="tagTrilho === 'div' ? 'div' : 'li'"
        v-for="(slide, indice) in slides"
        ref="itensRef"
        :key="indice"
        :class="classeItem"
        v-bind="atributosDoItem?.(indice) ?? {}"
      >
        <slot name="slide" :slide="slide" :indice="indice" />
      </component>
    </component>
    <template v-if="!controlesAntes">
      <slot
        v-if="$slots.controles"
        name="controles"
        :anterior="anterior"
        :proximo="proximo"
        :ir-para="irPara"
        :indice-atual="indiceAtual"
        :total="slides.length"
        :pode-voltar="podeVoltar()"
        :pode-avancar="podeAvancar()"
      />
      <div v-else :class="classeControles">
        <button
          type="button"
          class="ts-carrossel__seta"
          :aria-label="rotuloAnterior"
          :disabled="!podeVoltar()"
          @click="anterior"
        >
          <svg aria-hidden="true"><use href="#i-chevron-left" /></svg>
        </button>
        <button
          type="button"
          class="ts-carrossel__seta"
          :aria-label="rotuloProximo"
          :disabled="!podeAvancar()"
          @click="proximo"
        >
          <svg aria-hidden="true"><use href="#i-chevron-right" /></svg>
        </button>
      </div>
    </template>
    <div v-if="comPontos" class="ts-carrossel__pontos">
      <button
        v-for="(slide, indice) in slides"
        :key="indice"
        type="button"
        class="ts-carrossel__ponto"
        :aria-current="indice === indiceAtual"
        :aria-label="`Ir para o slide ${indice + 1} de ${slides.length}`"
        @click="irPara(indice)"
      />
    </div>
  </div>
</template>
