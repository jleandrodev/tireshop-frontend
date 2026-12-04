<script setup lang="ts">
import type { BlocoDeTexto } from '../../domain/bloco-de-texto'
import { nivelDasPerguntas } from '../../domain/politica'

// T-1009 · REQ-10-04, REQ-10-05, REQ-10-06: o corpo editorial, bloco a bloco, na ordem recebida,
// com as classes do protótipo (`politica.html.j2`, macro `bloco`). O HTML só entra como
// `HtmlSeguro` (já passou pela lista branca no adaptador); o texto nunca é alterado aqui. As
// perguntas do `faq` usam o `Acordeao` do kernel, um nível abaixo do último título (REQ-10-06).
const props = defineProps<{
  blocos: readonly BlocoDeTexto[]
  /** Prefixo dos ids das respostas do acordeão (único na página). */
  prefixoId?: string
  /** T-1616: `id` de cada título, pela posição do bloco (o sumário do artigo aponta para ele). */
  ancoras?: Readonly<Record<number, string>>
}>()

function nivel(indice: number) {
  return `h${nivelDasPerguntas({ blocos: props.blocos }, indice)}` as 'h2' | 'h3' | 'h4'
}

function perguntasDoBloco(bloco: Extract<BlocoDeTexto, { tipo: 'faq' }>) {
  return bloco.itens.map((item, indice) => ({
    id: `r${indice + 1}`,
    pergunta: item.pergunta,
    resposta: item.resposta,
  }))
}
</script>

<template>
  <div v-if="blocos.length" class="ts-politica__texto">
    <template v-for="(bloco, indice) in blocos" :key="indice">
      <p v-if="bloco.tipo === 'paragrafo'" v-html="bloco.html.html" />
      <component
        :is="`h${bloco.nivel}`"
        v-else-if="bloco.tipo === 'titulo'"
        :id="ancoras?.[indice]"
        >{{ bloco.texto }}</component
      >
      <ul v-else-if="bloco.tipo === 'lista'">
        <li v-for="(item, i) in bloco.itens" :key="i" v-html="item.html" />
      </ul>
      <ol v-else-if="bloco.tipo === 'passos'" class="ts-passos">
        <li v-for="(item, i) in bloco.itens" :key="i">
          <span class="ts-passos__n" aria-hidden="true">{{ i + 1 }}</span>
          <p v-html="item.html" />
        </li>
      </ol>
      <div v-else-if="bloco.tipo === 'aviso'" class="ts-politica__aviso">
        <Icone nome="info" />
        <p v-html="bloco.html.html" />
      </div>
      <Acordeao
        v-else-if="bloco.tipo === 'faq'"
        :itens="perguntasDoBloco(bloco)"
        :prefixo-id="`${prefixoId ?? 'bloco'}-${indice}`"
        :nivel-titulo="nivel(indice)"
      />
      <VideoInstitucional v-else-if="bloco.tipo === 'video'" :video="bloco.video" />
      <figure v-else-if="bloco.tipo === 'imagem'" class="ts-politica__figura">
        <img
          :src="bloco.imagem.src"
          :width="bloco.imagem.largura"
          :height="bloco.imagem.altura"
          :alt="bloco.imagem.alt"
          loading="lazy"
        />
        <figcaption v-if="bloco.legenda">{{ bloco.legenda }}</figcaption>
      </figure>
    </template>
  </div>
</template>
