<script setup lang="ts">
import { computed } from 'vue'
import '~/assets/css/blog.css'
import { rotas, useMetadados, useOrigemDoSite } from '~~/layers/shared'
import { useBuscaPneu } from '~~/layers/catalogo'
import {
  metadadosDaHomeDoBlog,
  useArtigosPaginados,
  useBlog,
  type ArtigoResumo,
  type ErroDoBlog,
  type PaginaDoBlog,
} from '~~/layers/blog'

// T-1619 · REQ-16-01, REQ-16-06 (wireframe P27): a home do blog. A página editorial (H1,
// introdução, destaque, temas) e a lista de artigos são buscas separadas, as duas no servidor: a
// falha de uma não derruba a outra.
// T-2007 · REQ-20-02, REQ-20-04: o layout das referências. Na primeira página: abertura do
// destaque, H1 e texto, mais lidos, categorias em ícones, duas seções de categoria e a faixa da
// busca de pneus; em todas, os recentes ao lado da barra lateral. `?busca=` lista os resultados.
const { obterPaginaDoBlog, listarArtigos } = useBlog()
const { opcoes, estado: estadoDaBusca, buscar } = useBuscaPneu()
const artigos = useArtigosPaginados({
  comBusca: true,
  href: (pagina, busca) => rotas.blog({ pagina, busca }),
})

/** As categorias com seção própria na home, na ordem (as que mais publicam no blog atual). */
const CATEGORIAS_DA_HOME = ['pneus', 'dicas'] as const

const busca = useAsyncData<{ blog: PaginaDoBlog | null; erro: ErroDoBlog | null }>(
  'blog:pagina',
  async () => {
    const resultado = await obterPaginaDoBlog()
    return resultado.ok
      ? { blog: resultado.valor, erro: null }
      : { blog: null, erro: resultado.erro }
  },
)
// A falha de uma seção só a esconde.
const secoes = useAsyncData<Record<string, ArtigoResumo[]>>('blog:secoes-da-home', async () => {
  const listas = await Promise.all(
    CATEGORIAS_DA_HOME.map((categoria) => listarArtigos({ categoria, pagina: 1 })),
  )
  return Object.fromEntries(
    CATEGORIAS_DA_HOME.map((categoria, i) => {
      const lista = listas[i]!
      return [categoria, lista.ok ? lista.valor.itens.slice(0, 3) : []]
    }),
  )
})

await Promise.all([busca, secoes, artigos.pronto])

const blog = computed(() => busca.data.value?.blog ?? null)
// T-1804 · REQ-18-04: o texto de apresentação e o destaque só na primeira página da listagem
// (sem `?pagina` ou com `pagina=1`); nas outras, H1 e lista. T-2007: na busca também.
const primeiraPagina = computed(() => artigos.pagina.value === 1 && !artigos.busca.value)
const destaque = computed(() => (primeiraPagina.value ? blog.value?.destaque : null))
const secoesDaHome = computed(() =>
  CATEGORIAS_DA_HOME.flatMap((slug) => {
    const categoria = blog.value?.categorias.find((item) => item.slug === slug)
    const itens = secoes.data.value?.[slug] ?? []
    return categoria && itens.length ? [{ categoria, artigos: itens }] : []
  }),
)
const tituloDaLista = computed(() =>
  artigos.busca.value ? `Resultados para “${artigos.busca.value}”` : 'Artigos recentes',
)

const origem = useOrigemDoSite()
const seo = computed(() =>
  blog.value
    ? metadadosDaHomeDoBlog(blog.value, artigos.lista.value, artigos.pagina.value, origem)
    : null,
)
useMetadados(() => seo.value?.metadados, { tituloPadrao: 'Blog | TireShop' })
</script>

<template>
  <div class="ts-blog-pagina">
    <div class="ts-container ts-blog-migalhas">
      <Migalhas :migalhas="seo?.migalhas ?? [{ rotulo: 'Blog', href: null }]" />
    </div>
    <AberturaDoDestaque v-if="destaque" :artigo="destaque" />
    <div class="ts-container ts-pagina ts-blog-conteudo">
      <header class="ts-blog-cabeca">
        <h1>{{ blog?.titulo ?? 'Blog TireShop' }}</h1>
        <TextoDeApoio v-if="blog && primeiraPagina" nivel-titulo="h2" :corpo="blog.introducao" />
      </header>
      <EstadoDeErro
        v-if="busca.data.value?.erro"
        :erro="busca.data.value.erro"
        @tentar="busca.refresh()"
      />
      <template v-if="blog && primeiraPagina">
        <DestaquesDoBlog :artigos="blog.maisLidos" />
        <CategoriasEmIcones :categorias="blog.categorias" />
        <SecaoDeCategoria
          v-for="secao in secoesDaHome"
          :key="secao.categoria.slug"
          :categoria="secao.categoria"
          :artigos="secao.artigos"
        />
        <section class="ts-blog-faixa" aria-labelledby="t-busca">
          <div class="ts-blog-faixa__texto">
            <p class="ts-blog-selo">Loja TireShop</p>
            <h2 id="t-busca" class="ts-blog-faixa__titulo">
              Encontre o pneu certo para o seu veículo
            </h2>
            <p>Escolha a medida e veja os pneus com estoque, das melhores marcas.</p>
          </div>
          <FiltroPneusCompacto :opcoes="opcoes" :estado="estadoDaBusca" @buscar="buscar" />
        </section>
      </template>
      <div class="ts-blog-colunas">
        <section class="ts-blog-secao ts-blog-colunas__principal" aria-labelledby="t-recentes">
          <h2 id="t-recentes" class="ts-blog__subtitulo ts-blog__subtitulo--barra">
            {{ tituloDaLista }}
          </h2>
          <ListaDeArtigos
            formato="lista"
            :estado="artigos.estado.value"
            :lista="artigos.lista.value"
            :erro="artigos.erro.value"
            :href="artigos.hrefDaPagina"
            :sem-o-artigo="destaque?.slug"
            :texto-vazio="
              artigos.busca.value
                ? 'Nenhum artigo tem esse termo. Tente outra palavra.'
                : 'Volte em breve ou escolha outro tema.'
            "
            @ir="artigos.irParaPagina"
            @tentar="artigos.tentarDeNovo"
          />
        </section>
        <BarraLateralDoBlog
          :termo="artigos.busca.value"
          :categorias="blog?.categorias ?? []"
          :artigos="primeiraPagina ? [] : (blog?.maisLidos ?? [])"
          :autores="blog?.autores ?? []"
        />
      </div>
    </div>
  </div>
</template>
