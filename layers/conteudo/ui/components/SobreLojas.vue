<script setup lang="ts">
import { rotas } from '#layers/shared'
import type { LojaDoSobre } from './SobreCartaoLoja.vue'

// T-1108 · REQ-11-06, REQ-11-12: os cartões das lojas (3 colunas no computador) e, fechando a
// lista, o texto de apoio com "Ver todas as lojas". Sem título visível: "Conheça nossas lojas
// físicas" já aparece uma vez, na linha de cima; aqui o nome acessível é `aria-label`. Sem lojas
// (lista vazia ou falha — a página não avisa erro de um bloco secundário), fica só o texto. Os
// dados chegam pela página (T-1215 liga `GET /lojas`).
withDefaults(
  defineProps<{
    lojas: readonly LojaDoSobre[]
    texto: string
    carregando?: boolean
  }>(),
  { carregando: false },
)
</script>

<template>
  <section id="lojas" class="ts-secao" aria-label="Lojas físicas">
    <div class="ts-container">
      <ol class="ts-sobre-lojas">
        <template v-if="carregando">
          <li v-for="n in 3" :key="n" aria-hidden="true">
            <Esqueleto largura="100%" :altura="520" />
          </li>
        </template>
        <template v-else>
          <li v-for="loja in lojas" :key="loja.slug">
            <SobreCartaoLoja :loja="loja" />
          </li>
        </template>
        <li class="ts-sobre-lojas__texto">
          <p>{{ texto }}</p>
          <a class="ts-btn ts-btn--outline" :href="rotas.lojas()">Ver todas as lojas</a>
        </li>
      </ol>
    </div>
  </section>
</template>
