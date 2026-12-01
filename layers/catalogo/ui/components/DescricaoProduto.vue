<script setup lang="ts">
import { ref, useId } from 'vue'
import type { HtmlSeguro } from '#layers/shared'

// T-0426 · REQ-04-12: a descrição vem recolhida (a máscara em CSS corta, mas o texto inteiro
// fica no HTML, para indexar), com "Ler mais" em contorno — largura total no celular, pelo CSS
// `.ts-descricao .ts-btn`. Mesmo comportamento do "Ler mais" de `TextoDeApoio` (shared/ui), que
// não serve aqui por trazer a própria moldura (`ts-seo`). Só entra `HtmlSeguro` no `v-html`.
defineProps<{ descricao: HtmlSeguro }>()

const id = useId()
const aberto = ref(false)
</script>

<template>
  <section id="descricao" class="ts-produto__secao" :aria-labelledby="`${id}-titulo`">
    <h2 :id="`${id}-titulo`">Descrição</h2>
    <div class="ts-descricao">
      <div
        :id="`${id}-corpo`"
        class="ts-descricao__corpo"
        :data-recolhido="!aberto"
        v-html="descricao.html"
      />
      <button
        class="ts-btn ts-btn--outline"
        type="button"
        :aria-expanded="aberto"
        :aria-controls="`${id}-corpo`"
        @click="aberto = !aberto"
      >
        {{ aberto ? 'Ler menos' : 'Ler mais' }}
      </button>
    </div>
  </section>
</template>
