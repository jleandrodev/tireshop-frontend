<script setup lang="ts">
import { computed } from 'vue'
import type { ErroDoKernel } from '#layers/shared'
import type { PaginaDeArtigos } from '../../domain/artigo'
import type { EstadoDaLista } from '../composables/use-artigos-paginados'

// T-1619 · REQ-16-01, REQ-16-02, REQ-16-04 (spec 16, seção 5): a grade paginada e os quatro
// estados dela.
// T-2007 · REQ-20-04, REQ-20-05: `formato="lista"` é o "Continue lendo" da referência (capa à
// esquerda, texto à direita); `semOsArtigos` tira o que já está no destaque ou no mosaico.
const props = withDefaults(
  defineProps<{
    estado: EstadoDaLista
    lista: PaginaDeArtigos | null
    erro: ErroDoKernel | null
    href: (pagina: number) => string
    /** Artigo que já está em destaque na página e não se repete na grade. */
    semOArtigo?: string
    semOsArtigos?: readonly string[]
    formato?: 'grade' | 'lista'
    textoVazio?: string
  }>(),
  {
    semOArtigo: undefined,
    semOsArtigos: () => [],
    formato: 'grade',
    textoVazio: 'Volte em breve ou escolha outro tema.',
  },
)

const emit = defineEmits<{ ir: [pagina: number]; tentar: [] }>()

const itens = computed(() =>
  (props.lista?.itens ?? []).filter(
    (item) => item.slug !== props.semOArtigo && !props.semOsArtigos.includes(item.slug),
  ),
)
</script>

<template>
  <div v-if="estado === 'carregando'" class="ts-blog-grade" aria-busy="true">
    <Esqueleto v-for="n in 3" :key="n" largura="100%" :altura="280" />
  </div>
  <EstadoDeErro v-else-if="estado === 'erro' && erro" :erro="erro" @tentar="emit('tentar')" />
  <EstadoVazio
    v-else-if="estado === 'vazio'"
    titulo="Ainda não há artigos aqui"
    :texto="textoVazio"
  />
  <template v-else-if="lista">
    <ul class="ts-blog-grade" :class="{ 'ts-blog-grade--lista': formato === 'lista' }">
      <li v-for="artigo in itens" :key="artigo.slug">
        <CardArtigo :artigo="artigo" />
      </li>
    </ul>
    <Paginacao
      :pagina-atual="lista.pagina"
      :total-paginas="lista.totalPaginas"
      :href="href"
      @ir="emit('ir', $event)"
    />
  </template>
</template>
