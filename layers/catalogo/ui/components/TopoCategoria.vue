<script setup lang="ts">
import type { Categoria } from '../../domain/categoria'

// T-0316 · REQ-03-01, REQ-03-02 (CA-03-01): migalhas, H1 e a contagem ("26 pneus · página 1 de
// 3") — classes `ts-categoria__*` do protótipo (`portal/alta-fidelidade/css/catalogo.css`). A
// arte do banner e o filtro de pneus (`.ts-categoria__hero`/`__arte`/`__filtro`, o widget do
// módulo 05) ficam fora: nenhuma CA desta task os exige, e `Categoria` ainda não mapeia `arte`.
defineProps<{
  categoria: Categoria
  total: number
  pagina: number
  totalPaginas: number
}>()
</script>

<template>
  <div>
    <Migalhas :migalhas="categoria.migalhas" />
    <header class="ts-categoria__cabeca">
      <h1>{{ categoria.titulo }}</h1>
      <p class="ts-categoria__contagem">
        {{ total }} pneus · página {{ pagina }} de {{ totalPaginas }}
      </p>
    </header>
  </div>
</template>
