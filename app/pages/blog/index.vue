<script setup lang="ts">
import { computed } from 'vue'
import '~/assets/css/blog.css'
import { rotas, useMetadados, useOrigemDoSite } from '~~/layers/shared'
import { useBuscaPneu } from '~~/layers/catalogo'
import {
  metadadosDaHomeDoBlog,
  useArtigosPaginados,
  useBlog,
  type ErroDoBlog,
  type PaginaDoBlog,
} from '~~/layers/blog'

// T-1619 · REQ-16-01, REQ-16-06 (wireframe P27): a home do blog. A página editorial (H1,
// introdução, destaque, temas) e a lista de artigos são buscas separadas, as duas no servidor: a
// falha de uma não derruba a outra.
const { obterPaginaDoBlog } = useBlog()
const { opcoes, estado: estadoDaBusca, buscar } = useBuscaPneu()
const artigos = useArtigosPaginados()

const busca = useAsyncData<{ blog: PaginaDoBlog | null; erro: ErroDoBlog | null }>(
  'blog:pagina',
  async () => {
    const resultado = await obterPaginaDoBlog()
    return resultado.ok
      ? { blog: resultado.valor, erro: null }
      : { blog: null, erro: resultado.erro }
  },
)

await Promise.all([busca, artigos.pronto])

const blog = computed(() => busca.data.value?.blog ?? null)
// T-1804 · REQ-18-04: o texto de apresentação e o destaque só na primeira página da listagem
// (sem `?pagina` ou com `pagina=1`); nas outras, H1 e lista.
const primeiraPagina = computed(() => artigos.pagina.value === 1)
const destaque = computed(() => (primeiraPagina.value ? blog.value?.destaque : null))

const origem = useOrigemDoSite()
const seo = computed(() =>
  blog.value
    ? metadadosDaHomeDoBlog(blog.value, artigos.lista.value, artigos.pagina.value, origem)
    : null,
)
useMetadados(() => seo.value?.metadados, { tituloPadrao: 'Blog | TireShop' })
</script>

<template>
  <div class="ts-container ts-pagina ts-blog-pagina">
    <Migalhas :migalhas="seo?.migalhas ?? [{ rotulo: 'Blog', href: null }]" />
    <header class="ts-blog-cabeca">
      <h1>{{ blog?.titulo ?? 'Blog TireShop' }}</h1>
      <TextoDeApoio v-if="blog && primeiraPagina" nivel-titulo="h2" :corpo="blog.introducao" />
    </header>
    <EstadoDeErro
      v-if="busca.data.value?.erro"
      :erro="busca.data.value.erro"
      @tentar="busca.refresh()"
    />
    <section v-if="destaque" aria-label="Artigo em destaque">
      <CardArtigo :artigo="destaque" nivel-titulo="h2" destaque />
    </section>
    <CategoriasDoBlog v-if="blog" :categorias="blog.categorias" />
    <section class="ts-blog-secao" aria-labelledby="t-recentes">
      <h2 id="t-recentes" class="ts-blog__subtitulo">Artigos recentes</h2>
      <ListaDeArtigos
        :estado="artigos.estado.value"
        :lista="artigos.lista.value"
        :erro="artigos.erro.value"
        :href="artigos.hrefDaPagina"
        :sem-o-artigo="destaque?.slug"
        @ir="artigos.irParaPagina"
        @tentar="artigos.tentarDeNovo"
      />
    </section>
    <MaisLidos v-if="blog" :artigos="blog.maisLidos" />
    <section v-if="blog?.autores.length" class="ts-blog-secao" aria-labelledby="t-autores">
      <h2 id="t-autores" class="ts-blog__subtitulo">Autores</h2>
      <ul class="ts-blog-autores">
        <li v-for="autor in blog.autores" :key="autor.slug">
          <NuxtLink class="ts-blog-tema" :to="rotas.blogAutor(autor.slug)">{{
            autor.nome
          }}</NuxtLink>
        </li>
      </ul>
      <NuxtLink class="ts-link" :to="rotas.blogAutores()">Conheça quem escreve</NuxtLink>
    </section>
    <section class="ts-blog-secao" aria-labelledby="t-busca">
      <h2 id="t-busca" class="ts-blog__subtitulo">Encontre o pneu certo para o seu veículo</h2>
      <FiltroPneusCompacto :opcoes="opcoes" :estado="estadoDaBusca" @buscar="buscar" />
    </section>
  </div>
</template>
