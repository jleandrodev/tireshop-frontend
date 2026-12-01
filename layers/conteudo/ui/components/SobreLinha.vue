<script setup lang="ts">
import { computed, useId } from 'vue'
import type { Linha } from '../../domain/institucional'

// T-1108 · REQ-11-03: uma linha de duas colunas do Sobre nós (`ts-sobre-dupla`) — texto de um
// lado, texto ou vídeo do outro, na ordem de `linhas()`. A seção leva o nome dos títulos das
// colunas de texto (`aria-labelledby`). `cinza`: o fundo alternado do protótipo.
const props = defineProps<{ linha: Linha; cinza?: boolean }>()

const id = useId()
const colunas = computed(() =>
  props.linha.map((coluna, indice) => ({ coluna, idDoTitulo: `${id}-c${indice}` })),
)
const temVideo = computed(() => props.linha.some((coluna) => coluna.tipo === 'video'))
const rotulos = computed(() =>
  colunas.value
    .filter(({ coluna }) => coluna.tipo === 'texto')
    .map(({ idDoTitulo }) => idDoTitulo)
    .join(' '),
)
</script>

<template>
  <section
    class="ts-secao"
    :class="{ 'ts-secao--cinza': cinza }"
    :aria-labelledby="rotulos || undefined"
  >
    <div class="ts-container ts-sobre-dupla" :class="{ 'ts-sobre-dupla--video': temVideo }">
      <template v-for="{ coluna, idDoTitulo } in colunas" :key="idDoTitulo">
        <div v-if="coluna.tipo === 'video'" class="ts-sobre-dupla__video">
          <VideoInstitucional :video="coluna.video" />
        </div>
        <SobreTexto
          v-else
          :titulo="coluna.titulo"
          :id-do-titulo="idDoTitulo"
          :blocos="coluna.blocos"
        />
      </template>
    </div>
  </section>
</template>
