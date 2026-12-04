<script setup lang="ts">
import { useId } from 'vue'
import { NOTA_MAXIMA } from '#layers/avaliacoes'

// T-1617 · REQ-16-05 (RNF-02): a nota como grupo de opções — setas do teclado, toque de 44 px e um
// nome por estrela ("4 estrelas"). A estrela é desenho; quem diz a nota é o texto.
defineProps<{ erro?: string }>()
const nota = defineModel<number | null>({ required: true })

const nome = useId()
const idErro = useId()
const rotulo = (n: number) => (n === 1 ? '1 estrela' : `${n} estrelas`)
</script>

<template>
  <fieldset class="ts-blog-nota">
    <legend>Sua nota</legend>
    <div class="ts-blog-nota__opcoes">
      <label v-for="n in NOTA_MAXIMA" :key="n" class="ts-blog-nota__opcao">
        <input
          v-model="nota"
          class="ts-blog-nota__radio"
          type="radio"
          :name="nome"
          :value="n"
          :aria-invalid="erro ? true : undefined"
          :aria-describedby="erro ? idErro : undefined"
        />
        <span class="ts-sr-only">{{ rotulo(n) }}</span>
        <Icone nome="star-cheia" :class="{ 'ts-blog-nota__vazia': !nota || n > nota }" />
      </label>
    </div>
    <p v-if="erro" :id="idErro" class="ts-blog-nota__erro">{{ erro }}</p>
  </fieldset>
</template>
