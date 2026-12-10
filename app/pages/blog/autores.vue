<script setup lang="ts">
import { computed } from 'vue'
import '~/assets/css/blog.css'
import { useMetadados, useOrigemDoSite } from '~~/layers/shared'
import {
  metadadosDosAutores,
  useBlog,
  type Autor,
  type CategoriaResumida,
  type ErroDoBlog,
} from '~~/layers/blog'

// T-1622 · REQ-16-04, REQ-16-06: quem escreve no blog.
// T-2010 · REQ-20-07: sem referência própria; a mesma faixa da página do autor e a grade de
// cards de autor ao lado da barra lateral.
const { listarAutores, listarCategorias } = useBlog()

const busca = useAsyncData<{ autores: Autor[]; erro: ErroDoBlog | null }>(
  'blog:autores',
  async () => {
    const resultado = await listarAutores()
    return resultado.ok
      ? { autores: resultado.valor, erro: null }
      : { autores: [], erro: resultado.erro }
  },
)
const categorias = useAsyncData<CategoriaResumida[]>('blog:categorias', async () => {
  const resultado = await listarCategorias()
  return resultado.ok ? resultado.valor : []
})

await Promise.all([busca, categorias])

const autores = computed(() => busca.data.value?.autores ?? [])
const origem = useOrigemDoSite()
const seo = metadadosDosAutores(origem)
useMetadados(() => seo.metadados)
</script>

<template>
  <div class="ts-blog-pagina">
    <div class="ts-container ts-blog-migalhas">
      <Migalhas :migalhas="seo.migalhas" />
    </div>
    <CabecaDeListagem
      selo="Blog TireShop"
      titulo="Autores do blog"
      apoio="Quem escreve os guias, as dicas e as explicações técnicas do blog."
      faixa
    />
    <div class="ts-container ts-pagina ts-blog-conteudo">
      <div class="ts-blog-colunas">
        <section class="ts-blog-secao ts-blog-colunas__principal" aria-labelledby="t-autores">
          <h2 id="t-autores" class="ts-blog__subtitulo ts-blog__subtitulo--barra">Quem escreve</h2>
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
          <ul v-else class="ts-blog-autores">
            <li v-for="autor in autores" :key="autor.slug">
              <CardAutor :autor="autor" nivel-titulo="h3" />
            </li>
          </ul>
        </section>
        <BarraLateralDoBlog :categorias="categorias.data.value ?? []" :chamada="false" />
      </div>
    </div>
  </div>
</template>
