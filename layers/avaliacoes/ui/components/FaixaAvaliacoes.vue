<script setup lang="ts">
import { computed, useId } from 'vue'
import { formatarNumero } from '#layers/shared'
import type { ResumoAvaliacoes } from '../../domain/resumo-avaliacoes'

// T-0708 · REQ-07-02, REQ-07-03 (spec 07, seção 6): a nota e os depoimentos em carrossel manual
// (o `Carrossel` de shared/ui: sem avanço automático). Na variante padrão é a faixa "O que dizem
// os clientes", com `section` e H2 próprios; na embutida (a seção do produto), só o miolo — o H2
// é o da seção que a recebe, e a legenda vem de quem a usa. Não busca nada: recebe o resumo.
const props = withDefaults(
  defineProps<{
    resumo: ResumoAvaliacoes
    variante?: 'padrao' | 'embutida'
    legenda?: string
  }>(),
  { variante: 'padrao', legenda: undefined },
)

const id = useId()
const legendaFinal = computed(
  () =>
    props.legenda ??
    `Média de ${formatarNumero(props.resumo.total)} avaliações de compras verificadas, pela Trustvox.`,
)
</script>

<template>
  <section
    v-if="variante === 'padrao'"
    id="avaliacoes"
    class="ts-secao"
    :aria-labelledby="`${id}-titulo`"
  >
    <div class="ts-container">
      <div class="ts-secao__cabeca">
        <h2 :id="`${id}-titulo`" class="ts-secao__titulo">O que dizem os clientes</h2>
      </div>
      <ReputacaoAvaliacoes :resumo="resumo" :legenda="legendaFinal" />
    </div>
  </section>
  <ReputacaoAvaliacoes v-else :resumo="resumo" :legenda="legendaFinal" />
</template>
