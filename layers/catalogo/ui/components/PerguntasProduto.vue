<script setup lang="ts">
import { computed, useId } from 'vue'
import type { PerguntaDoProduto } from '../../domain/produto'

// T-0426 · REQ-04-16: as perguntas do produto, no `Acordeao` de shared/ui (a primeira aberta).
const props = defineProps<{ perguntas: readonly PerguntaDoProduto[] }>()

const id = useId()
const itens = computed(() =>
  props.perguntas.map((item, indice) => ({
    id: `r${indice + 1}`,
    pergunta: item.pergunta,
    resposta: item.resposta,
  })),
)
</script>

<template>
  <section id="faq" class="ts-produto__secao" :aria-labelledby="`${id}-titulo`">
    <h2 :id="`${id}-titulo`">Perguntas frequentes</h2>
    <Acordeao :itens="itens" prefixo-id="faq" />
  </section>
</template>
