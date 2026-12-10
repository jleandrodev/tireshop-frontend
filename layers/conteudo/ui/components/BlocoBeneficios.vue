<script setup lang="ts">
import type { Destaque } from '../../domain/pagina-inicial'
import { iconeDaHome } from '../icones-da-home'

// T-0909 · REQ-09-05: as condições de compra, logo depois das ofertas, em fundo claro (classes
// `ts-beneficio*` do protótipo). Lista vazia: o bloco some.
// T-2108 · REQ-21-03: com `titulo` (landing page), o H2 da seção vem antes dos itens (os `h3`
// não ficam sem um H2 acima); sem ele, como na Home.
defineProps<{ itens: readonly Destaque[]; titulo?: string }>()
</script>

<template>
  <section
    v-if="itens.length"
    class="ts-secao ts-secao--beneficios"
    :aria-label="titulo ?? 'Condições de compra'"
  >
    <div class="ts-container">
      <div v-if="titulo" class="ts-secao__cabeca">
        <h2 class="ts-secao__titulo">{{ titulo }}</h2>
      </div>
      <ul class="ts-beneficios">
        <li v-for="item in itens" :key="item.titulo" class="ts-beneficio">
          <span class="ts-beneficio__icone" aria-hidden="true"
            ><svg><use :href="`#i-${iconeDaHome(item.icone)}`" /></svg
          ></span>
          <h3>{{ item.titulo }}</h3>
          <p>{{ item.texto }}</p>
        </li>
      </ul>
    </div>
  </section>
</template>
