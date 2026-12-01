<script setup lang="ts">
import { computed, useId } from 'vue'

// T-0426 · REQ-04-22: o lugar da seção de avaliações do produto, com o H2 e a nota. O carrossel
// de depoimentos e a lista "Todas as avaliações" são do módulo 07 e entram pelo encaixe padrão.
// A página só monta esta seção quando o produto tem avaliação.
const props = defineProps<{ nota: number; total: number }>()

const id = useId()
const notaTexto = computed(() =>
  props.nota.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
)
const cheias = computed(() => Math.round(props.nota))
</script>

<template>
  <section
    id="avaliacoes-produto"
    class="ts-produto__secao ts-produto__secao--avaliacoes"
    :aria-labelledby="`${id}-titulo`"
  >
    <h2 :id="`${id}-titulo`">Avaliações de quem comprou</h2>
    <div class="ts-reputacao">
      <div class="ts-nota">
        <p>
          <span class="ts-nota__valor">{{ notaTexto }}</span>
          <span class="ts-nota__de"> de 5</span>
        </p>
        <span class="ts-estrelas" aria-hidden="true">
          <Icone
            v-for="estrela in 5"
            :key="estrela"
            nome="star-cheia"
            :class="{ 'ts-estrela--vazia': estrela > cheias }"
          />
        </span>
        <p>{{ total }} avaliações de compras verificadas.</p>
      </div>
      <slot />
    </div>
  </section>
</template>
