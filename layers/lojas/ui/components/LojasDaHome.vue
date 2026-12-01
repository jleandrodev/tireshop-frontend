<script setup lang="ts">
import { rotas } from '#layers/shared'
import type { LojaResumo } from '../../domain/loja-resumo'
import type { EstadoDasLojasDaHome } from '../composables/use-lojas-da-home'
import CartaoLoja from './CartaoLoja.vue'

// T-0911 · REQ-09-06: a seção de lojas físicas da Home — os cartões (`CartaoLoja`) na ordem da API,
// numa `ol.ts-lojas` (grade de 5 no computador; no celular, o `componentes.css` a torna um carrossel
// manual, com as setas "Loja anterior" e "Próxima loja"), sobre o `Carrossel` de shared/ui.
// Carregando, 5 esqueletos do tamanho do cartão; sem lojas ou em erro, a seção some. O título e a
// introdução são texto do frontend (não estão no contrato; ver Pendências do módulo 09).
defineProps<{ lojas: readonly LojaResumo[]; estado: EstadoDasLojasDaHome }>()
</script>

<template>
  <section
    v-if="estado === 'carregando' || estado === 'sucesso'"
    id="lojas"
    class="ts-secao"
    aria-labelledby="t-lojas"
  >
    <div class="ts-container">
      <div class="ts-secao__cabeca">
        <div>
          <h2 id="t-lojas" class="ts-secao__titulo">
            Cinco lojas físicas, do Rio Grande do Sul a São Paulo
          </h2>
          <p class="ts-secao__intro">
            A TireShop vende pneus desde 2001. Cada loja é um autocenter com equipe e serviços
            próprios.
          </p>
        </div>
        <a class="ts-link" :href="rotas.lojas()">Ver todas as lojas</a>
      </div>
      <ol
        v-if="estado === 'carregando'"
        class="ts-lojas"
        aria-busy="true"
        aria-label="Lojas físicas"
      >
        <li v-for="n in 5" :key="n"><Esqueleto largura="100%" :altura="420" /></li>
      </ol>
      <Carrossel
        v-else
        :slides="lojas"
        aria-label="Lojas físicas"
        tag-trilho="ol"
        classe-raiz="ts-carrossel ts-lojas-carrossel"
        classe-trilho="ts-lojas"
        classe-controles="ts-carrossel__controles ts-lojas__controles"
        rotulo-anterior="Loja anterior"
        rotulo-proximo="Próxima loja"
      >
        <template #slide="{ slide }">
          <CartaoLoja :loja="slide" />
        </template>
      </Carrossel>
    </div>
  </section>
</template>
