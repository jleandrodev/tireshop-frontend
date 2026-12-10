<script setup lang="ts">
import { useId } from 'vue'
import { rotas } from '#layers/shared'
import type { ArtigoResumo, CategoriaResumida } from '../../domain/artigo'
import type { AutorResumo } from '../../domain/autor'

// T-2005 · REQ-20-02 a REQ-20-07: a barra lateral das referências, montada por dados: busca,
// chamada para a loja, categorias (com a atual marcada), mais lidos ou relacionados com miniatura
// e quem escreve. Cada bloco só aparece com dado. `fixa` (o artigo) prende ao rolar a chamada e os
// relacionados, a parte curta que cabe na tela; a busca e as categorias rolam com a página.
const props = withDefaults(
  defineProps<{
    termo?: string
    categorias?: readonly CategoriaResumida[]
    atual?: string
    artigos?: readonly ArtigoResumo[]
    tituloDosArtigos?: string
    autores?: readonly AutorResumo[]
    chamada?: boolean
    fixa?: boolean
  }>(),
  {
    termo: undefined,
    categorias: () => [],
    atual: undefined,
    artigos: () => [],
    tituloDosArtigos: 'Mais lidos',
    autores: () => [],
    chamada: true,
    fixa: false,
  },
)

const idAutores = useId()
</script>

<template>
  <aside
    class="ts-blog-lateral"
    :class="{ 'ts-blog-lateral--fixa': props.fixa }"
    aria-label="Mais do blog"
  >
    <BuscaNoBlog :termo="termo" />
    <ChamadaDaLoja v-if="chamada && !fixa" />
    <CategoriasDoBlog :categorias="categorias" :atual="atual" />
    <div v-if="fixa" class="ts-blog-lateral__fixa" data-lateral-fixa>
      <ChamadaDaLoja v-if="chamada" />
      <MaisLidos :artigos="artigos" :titulo="tituloDosArtigos" />
    </div>
    <MaisLidos v-else :artigos="artigos" :titulo="tituloDosArtigos" />
    <section
      v-if="autores.length"
      class="ts-blog-bloco ts-blog-quem-escreve"
      :aria-labelledby="idAutores"
    >
      <h2 :id="idAutores" class="ts-blog-bloco__titulo">Quem escreve</h2>
      <ul>
        <li v-for="autor in autores" :key="autor.slug">
          <AvatarDoAutor :autor="autor" mini />
          <NuxtLink class="ts-blog-quem-escreve__nome" :to="rotas.blogAutor(autor.slug)">{{
            autor.nome
          }}</NuxtLink>
        </li>
      </ul>
      <NuxtLink class="ts-link ts-blog-quem-escreve__todos" :to="rotas.blogAutores()"
        >Conheça quem escreve</NuxtLink
      >
    </section>
  </aside>
</template>
