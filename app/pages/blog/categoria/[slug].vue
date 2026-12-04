<script setup lang="ts">
import { computed } from 'vue'
import '~/assets/css/blog.css'
import { useMetadados, useOrigemDoSite } from '~~/layers/shared'
import {
  metadadosDaCategoriaDoBlog,
  useArtigosPaginados,
  useBlog,
  type CategoriaDoBlog,
  type CategoriaResumida,
  type ErroDoBlog,
} from '~~/layers/blog'

// T-1620 · REQ-16-02, REQ-16-06 (wireframe P29): uma categoria do blog. Categoria inexistente é
// 404; as outras categorias são um bloco à parte (a falha delas só as esconde).
const route = useRoute()
const slug = String(route.params.slug ?? '')
const { obterCategoria, listarCategorias } = useBlog()
const artigos = useArtigosPaginados({ categoria: slug })

type Dados = { categoria: CategoriaDoBlog | null; erro: ErroDoBlog | null; inexistente: boolean }

const busca = useAsyncData<Dados>(`blog:categoria:${slug}`, async () => {
  const resultado = await obterCategoria(slug)
  if (resultado.ok) return { categoria: resultado.valor, erro: null, inexistente: false }
  return resultado.erro.tipo === 'NaoEncontrado'
    ? { categoria: null, erro: null, inexistente: true }
    : { categoria: null, erro: resultado.erro, inexistente: false }
})
const outras = useAsyncData<CategoriaResumida[]>('blog:categorias', async () => {
  const resultado = await listarCategorias()
  return resultado.ok ? resultado.valor : []
})

await Promise.all([busca, outras, artigos.pronto])

if (busca.data.value?.inexistente) {
  throw createError({ statusCode: 404, statusMessage: 'Categoria não encontrada' })
}

const categoria = computed(() => busca.data.value?.categoria ?? null)
const origem = useOrigemDoSite()
const seo = computed(() =>
  categoria.value
    ? metadadosDaCategoriaDoBlog(categoria.value, artigos.lista.value, artigos.pagina.value, origem)
    : null,
)
useMetadados(() => seo.value?.metadados, { tituloPadrao: 'Blog | TireShop' })
</script>

<template>
  <div class="ts-container ts-pagina ts-blog-pagina">
    <Migalhas :migalhas="seo?.migalhas ?? [{ rotulo: 'Blog', href: '/blog' }]" />
    <EstadoDeErro
      v-if="busca.data.value?.erro"
      :erro="busca.data.value.erro"
      @tentar="busca.refresh()"
    />
    <template v-if="categoria">
      <header class="ts-blog-cabeca">
        <h1>{{ categoria.nome }}</h1>
        <TextoDeApoio nivel-titulo="h2" :corpo="categoria.introducao" />
      </header>
      <section class="ts-blog-secao" aria-labelledby="t-artigos">
        <h2 id="t-artigos" class="ts-blog__subtitulo">Artigos sobre {{ categoria.nome }}</h2>
        <ListaDeArtigos
          :estado="artigos.estado.value"
          :lista="artigos.lista.value"
          :erro="artigos.erro.value"
          :href="artigos.hrefDaPagina"
          @ir="artigos.irParaPagina"
          @tentar="artigos.tentarDeNovo"
        />
      </section>
    </template>
    <CategoriasDoBlog :categorias="outras.data.value ?? []" :atual="slug" titulo="Outros temas" />
  </div>
</template>
