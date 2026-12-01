<script setup lang="ts">
import { nextTick, ref } from 'vue'

// T-0609 · REQ-06-10 (RNF-02): "Tirar um" trava em `minimo`, "Pôr mais um" trava em `maximo`. Ao
// travar o botão que tinha o foco, o foco passa ao outro, para não se perder (REQ-06-10). A página
// de produto (módulo 04) reutiliza este componente.
const props = withDefaults(
  defineProps<{
    quantidade: number
    rotulo: string
    minimo?: number
    maximo?: number
  }>(),
  { minimo: 1, maximo: 8 },
)

const emit = defineEmits<{ alterar: [quantidade: number] }>()

const menos = ref<HTMLButtonElement>()
const mais = ref<HTMLButtonElement>()

async function mudar(delta: -1 | 1): Promise<void> {
  const nova = props.quantidade + delta
  if (nova < props.minimo || nova > props.maximo) return
  emit('alterar', nova)
  await nextTick()
  if (nova === props.minimo) mais.value?.focus()
  if (nova === props.maximo) menos.value?.focus()
}
</script>

<template>
  <div class="ts-qtd" role="group" :aria-label="rotulo">
    <button
      ref="menos"
      type="button"
      aria-label="Tirar um"
      :disabled="quantidade <= minimo"
      @click="mudar(-1)"
    >
      <svg aria-hidden="true"><use href="#i-minus" /></svg>
    </button>
    <output aria-live="polite">{{ quantidade }}</output>
    <button
      ref="mais"
      type="button"
      aria-label="Pôr mais um"
      :disabled="quantidade >= maximo"
      @click="mudar(1)"
    >
      <svg aria-hidden="true"><use href="#i-plus" /></svg>
    </button>
  </div>
</template>
