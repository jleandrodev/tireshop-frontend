<script setup lang="ts">
import { computed } from 'vue'
import { formatarData, rotas } from '#layers/shared'
import type { PedidoResumo } from '../../domain/pedido'

// T-1440 · REQ-14-10 (P12): um pedido na lista — número, data, situação, previsão, pneus, total e
// documentos. O total é o da API.
const props = withDefaults(defineProps<{ pedido: PedidoResumo; nivelTitulo?: 'h2' | 'h3' }>(), {
  nivelTitulo: 'h2',
})

const chegada = computed(() => {
  const { situacao, entregueEm, previsaoDeEntrega } = props.pedido
  if (situacao === 'entregue' && entregueEm) return `Entregue em ${formatarData(entregueEm)}`
  if (situacao === 'cancelado' || !previsaoDeEntrega) return ''
  return `Previsão de chegada: ${formatarData(previsaoDeEntrega)}`
})
</script>

<template>
  <article class="ts-pedido">
    <header class="ts-pedido__cabeca">
      <div>
        <component :is="nivelTitulo" class="ts-pedido__numero ts-num">
          Pedido {{ pedido.numero }}
        </component>
        <p class="ts-pedido__data">Feito em {{ formatarData(pedido.feitoEm, { ano: true }) }}</p>
      </div>
      <SituacaoDoPedido :situacao="pedido.situacao" />
    </header>
    <ul class="ts-pedido__itens">
      <li v-for="item in pedido.itens" :key="item.produtoId">
        <img
          :src="item.imagem.src"
          alt=""
          :width="72"
          :height="64"
          loading="lazy"
          decoding="async"
        />
        <p>
          <strong>{{ item.medida }}</strong>
          <span>{{ item.quantidade }} × {{ item.nome }}</span>
        </p>
      </li>
    </ul>
    <footer class="ts-pedido__rodape">
      <p class="ts-pedido__total">
        Total <strong class="ts-num">{{ pedido.total.formatar() }}</strong>
        <span v-if="chegada">{{ chegada }}</span>
      </p>
      <NuxtLink
        class="ts-btn ts-btn--ink"
        :to="rotas.pedido(pedido.numero)"
        :aria-label="`Ver detalhes do pedido ${pedido.numero}`"
      >
        Ver detalhes
      </NuxtLink>
    </footer>
    <DocumentosDoPedido :documentos="pedido.documentos" :numero="pedido.numero" />
  </article>
</template>
