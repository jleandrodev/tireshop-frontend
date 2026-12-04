<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { Nota } from '#layers/avaliacoes'
import { erroDeRede, formatarDataCurta } from '#layers/shared'
import type { AvaliacaoDoArtigo, AvaliacoesDoArtigo } from '../../domain/avaliacao-do-artigo'
import { iniciaisDoAutor } from '../../domain/autor'
import type { EstadoDasAvaliacoes } from '../composables/use-avaliacoes-do-artigo'

// T-1618 · REQ-16-05 (spec 16, seção 5): nota média, comentários aprovados (texto puro, nunca
// `v-html`), "Ver mais" e o formulário. O bloco avisa a própria falha; o artigo continua, e o
// formulário também.
const props = withDefaults(
  defineProps<{
    slug: string
    hrefPrivacidade: string
    estado: EstadoDasAvaliacoes
    primeira: AvaliacoesDoArtigo | null
    itens: readonly AvaliacaoDoArtigo[]
    restantes: number
    carregandoMais?: boolean
    erroAoCarregarMais?: boolean
  }>(),
  { carregandoMais: false, erroAoCarregarMais: false },
)

const emit = defineEmits<{ mais: []; tentar: [] }>()

const media = computed(() => {
  const valor = props.primeira?.resumo.media
  if (valor === null || valor === undefined) return null
  const nota = Nota.criar(valor)
  return nota.ok ? nota.valor : null
})
const contagem = (total: number) => (total === 1 ? '1 avaliação' : `${total} avaliações`)
const rotuloDaNota = (nota: number) => `${nota} de 5 estrelas`

const lista = ref<HTMLOListElement | null>(null)
watch(
  () => props.itens.length,
  async (agora, antes) => {
    if (agora <= antes || antes === 0) return
    await nextTick()
    const primeiraNova = lista.value?.children[antes]
    if (primeiraNova instanceof HTMLElement) primeiraNova.focus()
  },
)
</script>

<template>
  <section id="avaliacoes" class="ts-blog-avaliacoes" aria-labelledby="t-avaliacoes">
    <h2 id="t-avaliacoes">Avaliações e comentários</h2>

    <div v-if="estado === 'carregando'" aria-busy="true">
      <Esqueleto largura="100%" :altura="220" />
    </div>
    <EstadoDeErro
      v-else-if="estado === 'erro'"
      :erro="erroDeRede('avaliações do artigo')"
      @tentar="emit('tentar')"
    />
    <p v-else-if="estado === 'vazio'">Ninguém avaliou este artigo ainda. Seja o primeiro.</p>
    <template v-else>
      <p v-if="media" class="ts-blog-avaliacoes__media">
        <strong>{{ media.formatada }}</strong>
        <EstrelasAvaliacao :cheias="media.estrelasCheias()" />
        <span>{{ contagem(primeira!.resumo.total) }}</span>
      </p>
      <p v-if="primeira?.ilustrativo" class="ts-blog-avaliacoes__exemplo">
        Avaliações de exemplo, enquanto o blog não está ligado à base real.
      </p>
      <ol ref="lista" class="ts-blog-avaliacoes__lista" aria-live="polite">
        <li v-for="item in itens" :key="item.id" class="ts-avaliacao" tabindex="-1">
          <span class="ts-avaliacao__avatar" aria-hidden="true">{{
            iniciaisDoAutor(item.nome)
          }}</span>
          <div class="ts-avaliacao__quem">
            <strong>{{ item.nome }}</strong>
            <span
              ><time :datetime="item.publicadoEm">{{
                formatarDataCurta(item.publicadoEm)
              }}</time></span
            >
          </div>
          <EstrelasAvaliacao
            class="ts-avaliacao__estrelas"
            :cheias="item.nota"
            :rotulo="rotuloDaNota(item.nota)"
          />
          <p v-if="item.comentario" class="ts-avaliacao__texto">{{ item.comentario }}</p>
        </li>
      </ol>
      <div v-if="restantes > 0" class="ts-avaliacoes__acoes">
        <button
          class="ts-btn ts-btn--outline"
          type="button"
          :disabled="carregandoMais"
          :aria-busy="carregandoMais"
          @click="emit('mais')"
        >
          {{ carregandoMais ? 'Carregando…' : `Ver mais avaliações (restam ${restantes})` }}
        </button>
        <p v-if="erroAoCarregarMais" class="ts-avaliacoes__erro" role="alert">
          Não foi possível carregar mais avaliações. Tente de novo.
        </p>
      </div>
    </template>

    <div class="ts-blog-avaliacoes__enviar">
      <h3>Avalie este artigo</h3>
      <FormularioAvaliacao :slug="slug" :href-privacidade="hrefPrivacidade" />
    </div>
  </section>
</template>
