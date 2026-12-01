<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { formatarDataCurta } from '#layers/shared'
import type { Avaliacao } from '../../domain/avaliacao'

// T-0709 · REQ-07-04, REQ-07-05 (spec 07, seções 5 e 6): "Todas as avaliações", 5 por vez. Não
// busca nada: recebe os itens, quantas restam e o estado do "Ver mais". A lista é uma `ol` que
// anuncia a chegada de novas avaliações (`aria-live`); o foco vai à primeira nova. Avatar
// decorativo; o texto é texto puro (nunca `v-html`). O botão é de contorno, nunca verde. Com erro
// no "Ver mais", o que já estava na tela fica, e a mensagem aparece ao lado do botão.
const props = withDefaults(
  defineProps<{
    itens: readonly Avaliacao[]
    restantes: number
    carregandoMais?: boolean
    erroAoCarregarMais?: boolean
  }>(),
  { carregandoMais: false, erroAoCarregarMais: false },
)

const emit = defineEmits<{ mais: [] }>()

// A ordem de um `ref` em `v-for` não é garantida (docs do Vue): o item novo sai do DOM da `ol`.
const listaRef = ref<HTMLOListElement | null>(null)

watch(
  () => props.itens.length,
  async (agora, antes) => {
    if (agora <= antes) return
    await nextTick()
    const primeiraNova = listaRef.value?.children[antes]
    if (primeiraNova instanceof HTMLElement) primeiraNova.focus()
  },
)
</script>

<template>
  <div class="ts-avaliacoes">
    <h3 class="ts-avaliacoes__titulo">Todas as avaliações</h3>
    <ol ref="listaRef" class="ts-avaliacoes__lista" aria-live="polite">
      <li v-for="avaliacao in itens" :key="avaliacao.id" class="ts-avaliacao" tabindex="-1">
        <span class="ts-avaliacao__avatar" aria-hidden="true">{{ avaliacao.iniciais }}</span>
        <div class="ts-avaliacao__quem">
          <strong>{{ avaliacao.autor }}</strong>
          <span
            ><template v-if="avaliacao.local()">{{ avaliacao.local() }} · </template
            ><time :datetime="avaliacao.dataIso">{{
              formatarDataCurta(avaliacao.dataIso)
            }}</time></span
          >
        </div>
        <EstrelasAvaliacao
          class="ts-avaliacao__estrelas"
          :cheias="avaliacao.nota.estrelasCheias()"
          :rotulo="`${avaliacao.nota.valor} de 5 estrelas`"
        />
        <p class="ts-avaliacao__texto">{{ avaliacao.texto }}</p>
      </li>
    </ol>
    <div v-if="restantes > 0" class="ts-avaliacoes__acoes">
      <button
        class="ts-btn ts-btn--outline ts-avaliacoes__mais"
        type="button"
        :disabled="carregandoMais"
        :aria-busy="carregandoMais"
        @click="emit('mais')"
      >
        <template v-if="carregandoMais">Carregando…</template>
        <template v-else>Ver mais avaliações (restam {{ restantes }})</template>
      </button>
      <p v-if="erroAoCarregarMais" class="ts-avaliacoes__erro" role="alert">
        Não foi possível carregar mais avaliações. Tente de novo.
      </p>
    </div>
  </div>
</template>
