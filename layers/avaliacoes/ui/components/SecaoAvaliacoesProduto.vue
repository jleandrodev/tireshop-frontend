<script setup lang="ts">
import { computed } from 'vue'
import { plural } from '#layers/shared'
import { useAvaliacoesDoProduto } from '../composables/use-avaliacoes-do-produto'

// T-0711 · REQ-07-03..REQ-07-07, REQ-07-10 (spec 07, seção 5): o conteúdo da seção "Avaliações de
// quem comprou", no encaixe que a página de produto reservou (`AvaliacoesProduto`, T-0426, que
// tem a `section#avaliacoes-produto` e o H2). Busca só no navegador: o servidor manda os
// esqueletos. Resumo: esqueleto → faixa embutida (nota e 6 depoimentos) | some (sem avaliações)
// | erro com "Tentar de novo". Lista: 5 esqueletos → "Todas as avaliações" | some (6 ou menos) |
// erro com "Tentar de novo".
const props = defineProps<{ produtoId: string }>()

const {
  resumo,
  estado,
  erro,
  itens,
  restantes,
  estadoDaLista,
  erroDaLista,
  carregandoMais,
  erroAoCarregarMais,
  verMais,
  tentarDeNovo,
} = useAvaliacoesDoProduto(props.produtoId)

const legenda = computed(() =>
  resumo.value
    ? `${plural(resumo.value.total, 'avaliação de compra verificada', 'avaliações de compras verificadas')}, pela Trustvox.`
    : '',
)
</script>

<template>
  <div v-if="estado === 'carregando'" class="ts-reputacao" aria-busy="true">
    <Esqueleto largura="100%" :altura="220" />
    <div class="ts-avaliacoes__esqueletos-depoimentos">
      <Esqueleto largura="100%" :altura="220" />
      <Esqueleto largura="100%" :altura="220" />
    </div>
  </div>
  <EstadoDeErro v-else-if="estado === 'erro' && erro" :erro="erro" @tentar="tentarDeNovo" />
  <template v-else-if="estado === 'sucesso' && resumo">
    <FaixaAvaliacoes :resumo="resumo" variante="embutida" :legenda="legenda" />
    <div v-if="estadoDaLista === 'carregando'" class="ts-avaliacoes" aria-busy="true">
      <div class="ts-avaliacoes__lista">
        <Esqueleto v-for="n in 5" :key="n" largura="100%" :altura="112" />
      </div>
    </div>
    <div v-else-if="estadoDaLista === 'erro' && erroDaLista" class="ts-avaliacoes">
      <EstadoDeErro :erro="erroDaLista" @tentar="tentarDeNovo" />
    </div>
    <ListaAvaliacoes
      v-else-if="estadoDaLista === 'sucesso'"
      :itens="itens"
      :restantes="restantes"
      :carregando-mais="carregandoMais"
      :erro-ao-carregar-mais="erroAoCarregarMais !== undefined"
      @mais="verMais"
    />
  </template>
</template>
