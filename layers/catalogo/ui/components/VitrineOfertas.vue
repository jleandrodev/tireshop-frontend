<script setup lang="ts">
import type { ErroDeCatalogo } from '../../domain/portas'
import type { ProdutoResumo } from '../../domain/produto-resumo'
import type { EstadoDasOfertas } from '../composables/use-ofertas'

// T-0908 · REQ-09-04: "Ofertas da semana" — os 8 cards da vitrine na grade `ts-grade-produtos` (2
// linhas de 4 no computador; no celular o `home.css` esconde o 7º e o 8º: 3 linhas de 2).
// Carregando, 8 esqueletos do tamanho do card (sem salto de layout); em erro, a mensagem com
// "Tentar de novo"; sem produtos, a seção some. O Comprar do card sobe com o código do produto: é
// a página que chama o Carrinho (o Catálogo não o conhece). O destino de "Ver todas as promoções"
// vem por prop (não está no contrato de `/home`; ver Pendências do módulo 09).
defineProps<{
  estado: EstadoDasOfertas
  produtos: readonly ProdutoResumo[]
  erro: ErroDeCatalogo | null
  hrefTodas: string
}>()

const emit = defineEmits<{ comprar: [id: string]; 'tentar-de-novo': [] }>()
</script>

<template>
  <section v-if="estado !== 'vazio'" id="ofertas" class="ts-secao" aria-labelledby="t-ofertas">
    <div class="ts-container">
      <div class="ts-secao__cabeca">
        <div>
          <h2 id="t-ofertas" class="ts-secao__titulo">Ofertas da semana</h2>
          <p class="ts-secao__intro">
            Preços com o desconto já aplicado. Frete calculado pelo CEP na página de cada pneu.
          </p>
        </div>
        <a class="ts-link" :href="hrefTodas">Ver todas as promoções</a>
      </div>
      <EstadoDeErro
        v-if="estado === 'erro' && erro"
        :erro="erro"
        @tentar="emit('tentar-de-novo')"
      />
      <div v-else class="ts-grade-produtos" :aria-busy="estado === 'carregando'">
        <template v-if="estado === 'carregando'">
          <Esqueleto v-for="n in 8" :key="n" largura="100%" :altura="420" />
        </template>
        <template v-else>
          <CardProduto
            v-for="produto in produtos"
            :key="produto.id"
            :produto="produto"
            @comprar="emit('comprar', $event)"
          />
        </template>
      </div>
    </div>
  </section>
</template>
