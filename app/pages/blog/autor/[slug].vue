<script setup lang="ts">
import { computed } from 'vue'
import '~/assets/css/blog.css'
import { rotas, useMetadados, useOrigemDoSite } from '~~/layers/shared'
import {
  metadadosDoAutor,
  useArtigosPaginados,
  useBlog,
  type Autor,
  type ErroDoBlog,
} from '~~/layers/blog'

// T-1622 · REQ-16-04, REQ-16-06 (wireframe P31): o perfil e os artigos de um autor.
const route = useRoute()
const slug = String(route.params.slug ?? '')
const { obterAutor } = useBlog()
const artigos = useArtigosPaginados({ autor: slug })

type Dados = { autor: Autor | null; erro: ErroDoBlog | null; inexistente: boolean }

const busca = useAsyncData<Dados>(`blog:autor:${slug}`, async () => {
  const resultado = await obterAutor(slug)
  if (resultado.ok) return { autor: resultado.valor, erro: null, inexistente: false }
  return resultado.erro.tipo === 'NaoEncontrado'
    ? { autor: null, erro: null, inexistente: true }
    : { autor: null, erro: resultado.erro, inexistente: false }
})

await Promise.all([busca, artigos.pronto])

if (busca.data.value?.inexistente) {
  throw createError({ statusCode: 404, statusMessage: 'Autor não encontrado' })
}

const autor = computed(() => busca.data.value?.autor ?? null)
const origem = useOrigemDoSite()
const seo = computed(() =>
  autor.value ? metadadosDoAutor(autor.value, artigos.pagina.value, origem) : null,
)
useMetadados(() => seo.value?.metadados, { tituloPadrao: 'Blog | TireShop' })
</script>

<template>
  <div class="ts-container ts-pagina ts-blog-pagina">
    <Migalhas :migalhas="seo?.migalhas ?? [{ rotulo: 'Blog', href: rotas.blog() }]" />
    <EstadoDeErro
      v-if="busca.data.value?.erro"
      :erro="busca.data.value.erro"
      @tentar="busca.refresh()"
    />
    <template v-if="autor">
      <CardAutor :autor="autor" perfil nivel-titulo="h1" />
      <section class="ts-blog-secao" aria-labelledby="t-artigos">
        <h2 id="t-artigos" class="ts-blog__subtitulo">Artigos de {{ autor.nome }}</h2>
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
  </div>
</template>
