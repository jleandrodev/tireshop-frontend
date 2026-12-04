<script setup lang="ts">
import { computed } from 'vue'
import '~/assets/css/blog.css'
import { useMetadados, useOrigemDoSite } from '~~/layers/shared'
import { metadadosDosAutores, useBlog, type Autor, type ErroDoBlog } from '~~/layers/blog'

// T-1622 · REQ-16-04, REQ-16-06: quem escreve no blog.
const { listarAutores } = useBlog()

const busca = await useAsyncData<{ autores: Autor[]; erro: ErroDoBlog | null }>(
  'blog:autores',
  async () => {
    const resultado = await listarAutores()
    return resultado.ok
      ? { autores: resultado.valor, erro: null }
      : { autores: [], erro: resultado.erro }
  },
)

const autores = computed(() => busca.data.value?.autores ?? [])
const origem = useOrigemDoSite()
const seo = metadadosDosAutores(origem)
useMetadados(() => seo.metadados)
</script>

<template>
  <div class="ts-container ts-pagina ts-blog-pagina">
    <Migalhas :migalhas="seo.migalhas" />
    <header class="ts-blog-cabeca">
      <h1>Autores do blog</h1>
    </header>
    <EstadoDeErro
      v-if="busca.data.value?.erro"
      :erro="busca.data.value.erro"
      @tentar="busca.refresh()"
    />
    <EstadoVazio
      v-else-if="!autores.length"
      titulo="Ainda não há autores"
      texto="Volte em breve."
    />
    <ul v-else class="ts-blog-secao">
      <li v-for="autor in autores" :key="autor.slug">
        <CardAutor :autor="autor" />
      </li>
    </ul>
  </div>
</template>
