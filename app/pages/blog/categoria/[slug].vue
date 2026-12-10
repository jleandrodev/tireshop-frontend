<script setup lang="ts">
import { computed } from 'vue'
import '~/assets/css/blog.css'
import { rotas, useMetadados, useOrigemDoSite } from '~~/layers/shared'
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
// T-2008 · REQ-20-05: o layout da referência: cabeça com selo e contagem, mosaico na primeira
// página, grade ao lado da barra lateral e "Tudo sobre <categoria>" com a introdução no fim.
const route = useRoute()
const slug = String(route.params.slug ?? '')
const { obterCategoria, listarCategorias } = useBlog()
const artigos = useArtigosPaginados({
  categoria: slug,
  href: (pagina) => rotas.blogCategoria(slug, { pagina }),
})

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
// O mosaico só na primeira página e quando sobra grade depois dele (mais de 3 artigos).
const mosaico = computed(() => {
  const itens = artigos.lista.value?.itens ?? []
  return artigos.pagina.value === 1 && itens.length > 3 ? itens.slice(0, 3) : []
})
const origem = useOrigemDoSite()
const seo = computed(() =>
  categoria.value
    ? metadadosDaCategoriaDoBlog(categoria.value, artigos.lista.value, artigos.pagina.value, origem)
    : null,
)
useMetadados(() => seo.value?.metadados, { tituloPadrao: 'Blog | TireShop' })
</script>

<template>
  <div class="ts-container ts-pagina ts-blog-pagina ts-blog-conteudo">
    <Migalhas :migalhas="seo?.migalhas ?? [{ rotulo: 'Blog', href: rotas.blog() }]" />
    <EstadoDeErro
      v-if="busca.data.value?.erro"
      :erro="busca.data.value.erro"
      @tentar="busca.refresh()"
    />
    <template v-if="categoria">
      <CabecaDeListagem
        selo="Categoria"
        :titulo="categoria.nome"
        :apoio="categoria.seo.descricao"
        :total="artigos.lista.value?.total ?? null"
      />
      <MosaicoDaCategoria :artigos="mosaico" :nome="categoria.nome" />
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
            :sem-os-artigos="mosaico.map((artigo) => artigo.slug)"
            @ir="artigos.irParaPagina"
            @tentar="artigos.tentarDeNovo"
          />
        </section>
        <BarraLateralDoBlog :categorias="outras.data.value ?? []" :atual="slug" />
      </div>
      <section class="ts-blog-tudo-sobre" :aria-label="`Tudo sobre ${categoria.nome}`">
        <TextoDeApoio
          :titulo="`Tudo sobre ${categoria.nome}`"
          nivel-titulo="h2"
          :corpo="categoria.introducao"
        />
      </section>
    </template>
  </div>
</template>
