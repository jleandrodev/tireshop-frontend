<script setup lang="ts">
import { useId } from 'vue'
import { rotas } from '#layers/shared'

// T-2005 · REQ-20-02: a caixa "Buscar no blog". Formulário GET de verdade para a home do blog
// (`?busca=`), que funciona sem JavaScript e chega ao servidor como qualquer link.
defineProps<{ termo?: string }>()

const idCampo = useId()
const idTitulo = useId()
</script>

<template>
  <section class="ts-blog-bloco ts-blog-busca" role="search" :aria-labelledby="idTitulo">
    <h2 :id="idTitulo" class="ts-blog-bloco__titulo">Buscar no blog</h2>
    <form class="ts-blog-busca__form" method="get" :action="rotas.blog()">
      <label :for="idCampo" class="ts-sr-only">Termo da busca</label>
      <input
        :id="idCampo"
        class="ts-blog-busca__campo"
        type="search"
        name="busca"
        maxlength="80"
        placeholder="Buscar artigos…"
        :value="termo"
      />
      <button class="ts-blog-busca__botao" type="submit">
        <Icone nome="search" />
        <span class="ts-sr-only">Buscar</span>
      </button>
    </form>
  </section>
</template>
