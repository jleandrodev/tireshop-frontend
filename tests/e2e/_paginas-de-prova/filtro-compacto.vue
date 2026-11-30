<script setup lang="ts">
import { useBuscaPneu } from '~~/layers/catalogo'

// T-0513 · REQ-05-10 (CA-05-09): o filtro compacto (`FiltroPneusCompacto`, T-0510) fora do fluxo
// real de uma página de produto/política (módulos 04/10/11, ainda não construídos) — só pra
// medir altura/largura de verdade. `layout: false`: sem cabeçalho/rodapé reais, mesmo motivo de
// `/_prova/barra-fixa` (T-0219) — nunca uma tela de verdade.
definePageMeta({ layout: false })

const { opcoes, estado, buscar } = useBuscaPneu()
</script>

<template>
  <div>
    <h1>Página de prova: filtro compacto</h1>
    <FiltroPneusCompacto :opcoes="opcoes" :estado="estado" @buscar="buscar" />
  </div>
</template>
