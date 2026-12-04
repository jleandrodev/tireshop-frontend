<script setup lang="ts">
import type { Categoria } from '../../domain/categoria'

// T-0316 · REQ-03-01, REQ-03-02 (CA-03-01): migalhas, H1 e a contagem ("26 pneus · página 1 de
// 3") — classes `ts-categoria__*` do protótipo.
// T-1432 · REQ-14-02: o ícone do departamento ao lado do H1 (o nome no sprite vem da página, que
// o pede ao contexto Conteúdo) e "página X de Y" só quando há mais de uma página.
defineProps<{
  categoria: Categoria
  total: number
  pagina: number
  totalPaginas: number
  icone?: string
}>()
</script>

<template>
  <div>
    <Migalhas :migalhas="categoria.migalhas" />
    <header class="ts-categoria__cabeca">
      <Icone v-if="icone" class="ts-categoria__icone" :nome="icone" />
      <div>
        <h1>{{ categoria.titulo }}</h1>
        <p class="ts-categoria__contagem">
          {{ total }} pneus<template v-if="totalPaginas > 1">
            · página {{ pagina }} de {{ totalPaginas }}</template
          >
        </p>
      </div>
    </header>
  </div>
</template>
