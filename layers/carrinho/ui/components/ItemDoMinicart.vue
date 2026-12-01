<script setup lang="ts">
import type { ItemCarrinho } from '../../domain/carrinho'

// T-0609 · REQ-06-09, REQ-06-10: uma linha do minicart — foto, nome, preço à vista de cada um,
// quantidade e "Remover". O subtotal da linha só aparece quando a API o mandou
// (`subtotalAVista`, contrato de 26/11): o frontend não multiplica preço (antipadrão A8).
defineProps<{ item: ItemCarrinho }>()

const emit = defineEmits<{ alterar: [quantidade: number]; remover: [] }>()
</script>

<template>
  <li class="ts-minicart__item" :data-id="item.produto.id">
    <img :src="item.produto.imagem.src" alt="" width="72" height="72" decoding="async" />
    <div>
      <p class="ts-minicart__nome">{{ item.produto.nome }}</p>
      <p v-if="item.produto.preco" class="ts-minicart__unit">
        {{ item.produto.preco.aVista.valor.formatar() }} à vista, cada
      </p>
      <div class="ts-minicart__linha">
        <SeletorDeQuantidade
          :quantidade="item.quantidade"
          :rotulo="`Quantidade de ${item.produto.nome}`"
          @alterar="emit('alterar', $event)"
        />
        <span v-if="item.subtotalAVista" class="ts-minicart__subtotal ts-num">
          {{ item.subtotalAVista.formatar() }}
        </span>
      </div>
      <button
        type="button"
        class="ts-minicart__remover"
        :aria-label="`Remover ${item.produto.nome}`"
        @click="emit('remover')"
      >
        <svg aria-hidden="true"><use href="#i-trash-2" /></svg>
        Remover
      </button>
    </div>
  </li>
</template>
