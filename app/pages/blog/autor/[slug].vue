<script setup lang="ts">
import { computed } from 'vue'
import '~/assets/css/blog.css'
import { rotas, useMetadados, useOrigemDoSite } from '~~/layers/shared'
import {
  metadadosDoAutor,
  useArtigosPaginados,
  useBlog,
  type Autor,
  type CategoriaResumida,
  type ErroDoBlog,
} from '~~/layers/blog'

// T-1622 · REQ-16-04, REQ-16-06 (wireframe P31): o perfil e os artigos de um autor.
// T-2010 · REQ-20-07: o layout da referência: faixa clara com avatar, selo "Autor", H1, bio e a
// contagem; "Últimos artigos" ao lado da barra lateral (busca e categorias).
const route = useRoute()
const slug = String(route.params.slug ?? '')
const { obterAutor, listarCategorias } = useBlog()
const artigos = useArtigosPaginados({
  autor: slug,
  href: (pagina) => rotas.blogAutor(slug, { pagina }),
})

type Dados = { autor: Autor | null; erro: ErroDoBlog | null; inexistente: boolean }

const busca = useAsyncData<Dados>(`blog:autor:${slug}`, async () => {
  const resultado = await obterAutor(slug)
  if (resultado.ok) return { autor: resultado.valor, erro: null, inexistente: false }
  return resultado.erro.tipo === 'NaoEncontrado'
    ? { autor: null, erro: null, inexistente: true }
    : { autor: null, erro: resultado.erro, inexistente: false }
})
const categorias = useAsyncData<CategoriaResumida[]>('blog:categorias', async () => {
  const resultado = await listarCategorias()
  return resultado.ok ? resultado.valor : []
})

await Promise.all([busca, categorias, artigos.pronto])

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
  <div class="ts-blog-pagina">
    <div class="ts-container ts-blog-migalhas">
      <Migalhas :migalhas="seo?.migalhas ?? [{ rotulo: 'Blog', href: rotas.blog() }]" />
    </div>
    <div v-if="busca.data.value?.erro" class="ts-container ts-pagina">
      <EstadoDeErro :erro="busca.data.value.erro" @tentar="busca.refresh()" />
    </div>
    <template v-if="autor">
      <CabecaDeListagem
        selo="Autor"
        :titulo="autor.nome"
        :apoio="autor.bio"
        :total="autor.totalDeArtigos"
        faixa
      >
        <template #avatar>
          <AvatarDoAutor :autor="autor" grande />
        </template>
      </CabecaDeListagem>
      <div class="ts-container ts-pagina ts-blog-conteudo">
        <div class="ts-blog-colunas">
          <section class="ts-blog-secao ts-blog-colunas__principal" aria-labelledby="t-artigos">
            <h2 id="t-artigos" class="ts-blog__subtitulo ts-blog__subtitulo--barra">
              Últimos artigos
            </h2>
            <ListaDeArtigos
              :estado="artigos.estado.value"
              :lista="artigos.lista.value"
              :erro="artigos.erro.value"
              :href="artigos.hrefDaPagina"
              @ir="artigos.irParaPagina"
              @tentar="artigos.tentarDeNovo"
            />
          </section>
          <BarraLateralDoBlog :categorias="categorias.data.value ?? []" :chamada="false" />
        </div>
      </div>
    </template>
  </div>
</template>
