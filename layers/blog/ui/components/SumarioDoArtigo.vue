<script setup lang="ts">
import { ref, useId } from 'vue'
import type { ItemDoSumario } from '../../domain/texto-do-artigo'

// T-1616 · REQ-16-03 (retorno LS12, wireframe P30, bloco 4): o sumário, recolhido no celular (o
// botão só aparece ali, pelo CSS). Os links ficam no HTML mesmo recolhidos.
defineProps<{ itens: readonly ItemDoSumario[] }>()

const aberto = ref(false)
const idLista = useId()
const idTitulo = useId()
</script>

<template>
  <nav v-if="itens.length > 1" class="ts-blog-sumario" :aria-labelledby="idTitulo">
    <h2 :id="idTitulo" class="ts-blog-sumario__titulo">Neste artigo</h2>
    <button
      type="button"
      class="ts-blog-sumario__botao"
      :aria-expanded="aberto"
      :aria-controls="idLista"
      @click="aberto = !aberto"
    >
      {{ aberto ? 'Esconder as seções' : `Mostrar as ${itens.length} seções` }}
    </button>
    <ol :id="idLista" :data-aberto="aberto">
      <li v-for="item in itens" :key="item.ancora">
        <a :href="`#${item.ancora}`" @click="aberto = false">{{ item.texto }}</a>
      </li>
    </ol>
  </nav>
</template>
