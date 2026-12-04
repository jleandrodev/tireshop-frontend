<script setup lang="ts">
import { rotas } from '#layers/shared'
import type { ItemCarrinho } from '../../domain/carrinho'

// T-1444 · REQ-14-13 (P07, bloco 2): um pneu na página do carrinho, com a medida em destaque,
// quantidade e "Remover". O total da linha só aparece quando a API o manda (`subtotalAVista`):
// o frontend não multiplica preço.
defineProps<{ item: ItemCarrinho }>()

const emit = defineEmits<{ alterar: [quantidade: number]; remover: [] }>()
</script>

<template>
  <li class="ts-carrinho__item" :data-id="item.produto.id">
    <img
      class="ts-carrinho__foto"
      :src="item.produto.imagem.src"
      alt=""
      width="112"
      height="112"
      decoding="async"
    />
    <div class="ts-carrinho__dados">
      <p v-if="item.produto.marca" class="ts-carrinho__marca">{{ item.produto.marca.nome }}</p>
      <p v-if="item.produto.medida" class="ts-carrinho__medida">{{ item.produto.medida.rotulo }}</p>
      <h3 class="ts-carrinho__nome">
        <NuxtLink :to="rotas.produto(item.produto)">{{ item.produto.nome }}</NuxtLink>
      </h3>
      <p v-if="item.produto.preco" class="ts-carrinho__unitario">
        {{ item.produto.preco.aVista.valor.formatar() }} à vista, cada
      </p>
    </div>
    <div class="ts-carrinho__acoes">
      <SeletorDeQuantidade
        :quantidade="item.quantidade"
        :rotulo="`Quantidade de ${item.produto.nome}`"
        @alterar="emit('alterar', $event)"
      />
      <button
        type="button"
        class="ts-carrinho__remover"
        :aria-label="`Remover ${item.produto.nome}`"
        @click="emit('remover')"
      >
        <Icone nome="trash-2" />Remover
      </button>
    </div>
    <p v-if="item.subtotalAVista" class="ts-carrinho__subtotal">
      <strong class="ts-num">{{ item.subtotalAVista.formatar() }}</strong>
      <span>à vista</span>
    </p>
  </li>
</template>
