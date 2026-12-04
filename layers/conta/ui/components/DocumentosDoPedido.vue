<script setup lang="ts">
import { rotuloDoDocumento, type DocumentoDoPedido } from '../../domain/pedido'

// T-1440, T-1441 · REQ-14-10, REQ-14-11 (P12, P13): Nota Fiscal e Termo de Garantia, disponíveis
// ou em preparação.
defineProps<{ documentos: readonly DocumentoDoPedido[]; numero: string }>()
</script>

<template>
  <ul v-if="documentos.length > 0" class="ts-documentos">
    <li v-for="documento in documentos" :key="documento.tipo">
      <a
        v-if="documento.url"
        class="ts-documento"
        :href="documento.url"
        target="_blank"
        rel="noopener"
        :aria-label="`Baixar ${rotuloDoDocumento(documento.tipo)} do pedido ${numero} (PDF)`"
      >
        <Icone nome="file-text" />{{ rotuloDoDocumento(documento.tipo) }}
      </a>
      <span v-else class="ts-documento ts-documento--espera">
        <Icone nome="file-text" />{{ rotuloDoDocumento(documento.tipo) }}: em preparação
      </span>
    </li>
  </ul>
</template>
