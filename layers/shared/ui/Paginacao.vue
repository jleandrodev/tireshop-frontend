<script setup lang="ts">
import { computed } from 'vue'
import type { Pagina } from '../domain/pagina'

// T-0114 · REQ-01-15 (RF-17, RNF-02): só emite `ir` — a tela decide entre navegar pelo `href`
// (real, pra funcionar sem JS e ser rastreável) ou refazer a busca sem mudar de rota.
const props = defineProps<{
  dados?: Pagina<unknown>
  paginaAtual?: number
  totalPaginas?: number
  href: (pagina: number) => string
}>()

const emit = defineEmits<{ ir: [pagina: number] }>()

const paginaAtual = computed(() => props.dados?.pagina ?? props.paginaAtual ?? 1)
const totalPaginas = computed(() => props.dados?.totalPaginas ?? props.totalPaginas ?? 1)

// T-1614 · REQ-16-01, REQ-16-02 (T-1410): até 7 páginas, todas; acima disso, a primeira, a última,
// a atual com as vizinhas e reticências no que foi pulado. `null` é uma reticência.
const numeros = computed<readonly (number | null)[]>(() => {
  const total = totalPaginas.value
  const todas = Array.from({ length: total }, (_, i) => i + 1)
  if (total <= 7) return todas
  const atual = paginaAtual.value
  const inicio = Math.max(2, Math.min(atual - 1, total - 4))
  const fim = Math.min(total - 1, Math.max(atual + 1, 5))
  const meio = todas.slice(inicio - 1, fim)
  return [
    1,
    // Uma página só escondida aparece: a reticência ocuparia o mesmo lugar.
    ...(inicio > 3 ? [null] : inicio === 3 ? [2] : []),
    ...meio,
    ...(fim < total - 2 ? [null] : fim === total - 2 ? [total - 1] : []),
    total,
  ]
})

function aoClicar(evento: MouseEvent, pagina: number): void {
  evento.preventDefault()
  emit('ir', pagina)
}
</script>

<template>
  <nav v-if="totalPaginas > 1" class="ts-paginacao" aria-label="Páginas">
    <ol>
      <li v-for="(n, indice) in numeros" :key="n ?? `salto-${indice}`">
        <span v-if="n === null" aria-hidden="true">…</span>
        <span v-else-if="n === paginaAtual" aria-current="page">{{ n }}</span>
        <a v-else :href="href(n)" @click="aoClicar($event, n)">{{ n }}</a>
      </li>
    </ol>
    <a
      v-if="paginaAtual < totalPaginas"
      class="ts-btn ts-btn--outline"
      :href="href(paginaAtual + 1)"
      @click="aoClicar($event, paginaAtual + 1)"
    >
      Próxima página
      <svg aria-hidden="true"><use href="#i-chevron-right" /></svg>
    </a>
  </nav>
</template>
