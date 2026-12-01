<script setup lang="ts">
import { computed } from 'vue'
import { linkDoWhatsapp, rotas } from '#layers/shared'
import type { Produto } from '../../domain/produto'

// T-0425 · REQ-04-04, REQ-04-05, REQ-04-08, REQ-04-09: o cartão de compra — cabeça, preços,
// quantidade, Comprar, dica de pares, WhatsApp, link do Comparar e o lugar do simulador de frete.
// T-0429 · REQ-04-20: a variante sai do próprio `Produto` (`podeComprar()` e `mostraPreco()`),
// sem `if` de disponibilidade espalhado: sem estoque, o cartão troca a compra pelo
// `BlocoSemEstoque`. O frete (Entrega) e o Avise-me (Relacionamento) entram por encaixe — o
// Catálogo não conhece os outros contextos (context-map.md); quem compõe é a página.
const props = withDefaults(
  defineProps<{
    produto: Produto
    quantidade: number
    whatsapp: string | null
    minimo?: number
    maximo?: number
    alternativas?: boolean
  }>(),
  { minimo: 1, maximo: 8, alternativas: true },
)

const emit = defineEmits<{ comprar: []; 'update:quantidade': [quantidade: number] }>()

const vendavel = computed(() => props.produto.podeComprar() && props.produto.mostraPreco())
</script>

<template>
  <div class="ts-compra">
    <CabecaProduto :produto="produto" />
    <template v-if="vendavel && produto.preco">
      <PrecosProduto :preco="produto.preco" :formas-pagamento="produto.formasPagamento" />
      <div class="ts-compra__acoes">
        <SeletorQuantidade
          :model-value="quantidade"
          :minimo="minimo"
          :maximo="maximo"
          @update:model-value="emit('update:quantidade', $event)"
        />
        <button
          class="ts-btn ts-btn--acao ts-btn--block ts-compra__comprar"
          type="button"
          @click="emit('comprar')"
        >
          <Icone nome="shopping-cart" />Comprar
        </button>
      </div>
      <p class="ts-compra__kit">
        Dica: a troca em pares (2) ou no jogo completo (4) mantém o carro equilibrado.
      </p>
      <a
        v-if="whatsapp"
        class="ts-btn ts-btn--whatsapp ts-btn--block"
        :href="linkDoWhatsapp(whatsapp)"
        ><Icone nome="whatsapp" />Tirar dúvida no WhatsApp</a
      >
      <a class="ts-link ts-compra__comparar" :href="rotas.comparar([produto.id])"
        >Comparar com outros pneus</a
      >
      <slot name="frete" />
    </template>
    <BlocoSemEstoque v-else :produto="produto" :whatsapp="whatsapp" :alternativas="alternativas">
      <slot name="aviso" />
    </BlocoSemEstoque>
  </div>
</template>
