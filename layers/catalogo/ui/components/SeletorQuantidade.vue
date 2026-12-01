<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'

// T-0421 · REQ-04-07 (RF-09): a quantidade do cartão de compra. Os limites chegam por `props`: a
// regra de 1 a 8 é do Carrinho, e o Catálogo não conhece o Carrinho (context-map.md) — por isso
// este componente é do Catálogo, e não o `SeletorDeQuantidade` do minicart; quem passa os
// limites é a página. Valor recebido fora dos limites é mostrado dentro deles. Ao travar o botão
// que tinha o foco, o foco passa ao outro (mesmo cuidado do minicart, T-0609).
const props = withDefaults(
  defineProps<{ modelValue: number; minimo?: number; maximo?: number }>(),
  {
    minimo: 1,
    maximo: 8,
  },
)

const emit = defineEmits<{ 'update:modelValue': [quantidade: number] }>()

const menos = ref<HTMLButtonElement>()
const mais = ref<HTMLButtonElement>()

const valor = computed(() => Math.min(Math.max(props.modelValue, props.minimo), props.maximo))

async function mudar(delta: -1 | 1): Promise<void> {
  const nova = valor.value + delta
  if (nova < props.minimo || nova > props.maximo) return
  emit('update:modelValue', nova)
  await nextTick()
  if (nova === props.minimo) mais.value?.focus()
  if (nova === props.maximo) menos.value?.focus()
}
</script>

<template>
  <div class="ts-qtd ts-compra__qtd" role="group" aria-label="Quantidade de pneus">
    <span class="ts-compra__qtd-rotulo" aria-hidden="true">Quantidade</span>
    <button
      ref="menos"
      type="button"
      aria-label="Menos um pneu"
      :disabled="valor <= minimo"
      @click="mudar(-1)"
    >
      <Icone nome="minus" />
    </button>
    <output aria-live="polite">{{ valor }}</output>
    <button
      ref="mais"
      type="button"
      aria-label="Mais um pneu"
      :disabled="valor >= maximo"
      @click="mudar(1)"
    >
      <Icone nome="plus" />
    </button>
  </div>
</template>
