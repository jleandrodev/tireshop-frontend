<script setup lang="ts">
import type { BlocoDeTexto } from '../../domain/bloco-de-texto'

// T-1108 · REQ-11-03, REQ-11-07: uma coluna de texto do Sobre nós (`ts-sobre-texto`), com as
// classes do protótipo — diferente do corpo das políticas (`BlocosDeTexto`), que tem outra
// tipografia. Parágrafo, subtítulo, lista (as cidades, `ts-sobre-cidades`) e aviso (a caixa
// `ts-sobre-contato`; Pendências do módulo 11). O HTML só entra como `HtmlSeguro`. Passos, FAQ e
// vídeo não aparecem numa coluna de texto (o vídeo é coluna própria, `linhas()`).
defineProps<{
  blocos: readonly BlocoDeTexto[]
  titulo?: string
  idDoTitulo?: string
}>()
</script>

<template>
  <div class="ts-sobre-texto">
    <h2 v-if="titulo" :id="idDoTitulo">{{ titulo }}</h2>
    <template v-for="(bloco, indice) in blocos" :key="indice">
      <p v-if="bloco.tipo === 'paragrafo'" v-html="bloco.html.html" />
      <component :is="`h${bloco.nivel}`" v-else-if="bloco.tipo === 'titulo'">{{
        bloco.texto
      }}</component>
      <ul v-else-if="bloco.tipo === 'lista'" class="ts-sobre-cidades">
        <li v-for="(item, i) in bloco.itens" :key="i" v-html="item.html" />
      </ul>
      <div v-else-if="bloco.tipo === 'aviso'" class="ts-sobre-contato">
        <p v-html="bloco.html.html" />
      </div>
    </template>
  </div>
</template>
