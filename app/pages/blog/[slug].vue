<script setup lang="ts">
import { computed, onMounted } from 'vue'
import '~/assets/css/blog.css'
import '~/assets/css/formularios.css'
import '~/assets/css/institucional.css'
import { rotas, useMedicao, useMetadados, useOrigemDoSite } from '~~/layers/shared'
import { useBuscaPneu } from '~~/layers/catalogo'
import { useCarrinho } from '~~/layers/carrinho'
import {
  metadadosDoArtigo,
  dividirCorpoNaIntroducao,
  sumarioDe,
  useAvaliacoesDoArtigo,
  useBlog,
  type Artigo,
  type CategoriaResumida,
  type ErroDoBlog,
} from '~~/layers/blog'

// T-1621 · REQ-16-03, REQ-16-05, REQ-16-06 (wireframe P30): o artigo. Artigo e avaliações são
// buscas separadas, no servidor: as avaliações podem falhar sem levar o texto junto. Os pneus
// citados usam o card do catálogo; quem junta com o carrinho é a página.
// T-2009 · REQ-20-06: o layout da referência: abertura dividida, migalhas e duas colunas, o texto
// e a barra lateral (fixa ao rolar no computador). A ordem resumo → sumário → corpo do módulo 18
// continua a mesma.
const route = useRoute()
const slug = String(route.params.slug ?? '')
const { obterArtigo, listarCategorias } = useBlog()
const { opcoes, estado: estadoDaBusca, buscar } = useBuscaPneu()
const { comprar } = useCarrinho()
const avaliacoes = useAvaliacoesDoArtigo(slug)

type Dados = { artigo: Artigo | null; erro: ErroDoBlog | null; inexistente: boolean }

const busca = useAsyncData<Dados>(`blog:artigo:${slug}`, async () => {
  const resultado = await obterArtigo(slug)
  if (resultado.ok) return { artigo: resultado.valor, erro: null, inexistente: false }
  return resultado.erro.tipo === 'NaoEncontrado'
    ? { artigo: null, erro: null, inexistente: true }
    : { artigo: null, erro: resultado.erro, inexistente: false }
})
// A barra lateral: a falha das categorias só esconde o bloco.
const categorias = useAsyncData<CategoriaResumida[]>('blog:categorias', async () => {
  const resultado = await listarCategorias()
  return resultado.ok ? resultado.valor : []
})

await Promise.all([busca, categorias, avaliacoes.pronto])

if (busca.data.value?.inexistente) {
  throw createError({ statusCode: 404, statusMessage: 'Artigo não encontrado' })
}

const artigo = computed(() => busca.data.value?.artigo ?? null)
// T-1803 · REQ-18-03: com resumo, o sumário vem logo depois dele e antes do corpo inteiro; sem
// resumo, vem depois da introdução (os blocos antes do primeiro H2). Os índices das âncoras são os
// do trecho que vem depois do sumário.
const partes = computed(() => {
  const corpo = artigo.value?.corpo ?? []
  return artigo.value?.resumoDoTexto
    ? { introducao: [], resto: corpo }
    : dividirCorpoNaIntroducao(corpo)
})
const sumario = computed(() => sumarioDe(partes.value.resto))
const ancoras = computed(() =>
  Object.fromEntries(sumario.value.map((item) => [item.indice, item.ancora])),
)
const media = computed(() => avaliacoes.primeira.value?.resumo ?? null)

// T-1713 · REQ-17-03
const medidor = useMedicao()
onMounted(() => {
  if (!artigo.value) return
  const categoria = artigo.value.categoria.slug
  medidor.registrar({ nome: 'view_article', artigo: slug, categoria })
})

function comprarPorId(id: string): void {
  const produto = artigo.value?.produtosRelacionados.find((item) => item.id === id)
  if (produto) void comprar(produto)
}

const origem = useOrigemDoSite()
const enderecoDoArtigo = computed(() => `${origem}${rotas.blogArtigo(slug)}`)
const seo = computed(() =>
  artigo.value ? metadadosDoArtigo(artigo.value, avaliacoes.primeira.value, origem) : null,
)
useMetadados(() => seo.value?.metadados, { tituloPadrao: 'Blog | TireShop' })
</script>

<template>
  <div class="ts-blog-pagina">
    <div v-if="busca.data.value?.erro" class="ts-container ts-pagina">
      <Migalhas :migalhas="[{ rotulo: 'Blog', href: rotas.blog() }]" />
      <EstadoDeErro :erro="busca.data.value.erro" @tentar="busca.refresh()" />
    </div>
    <article v-if="artigo" class="ts-blog-artigo">
      <AberturaDoArtigo :artigo="artigo" :media="media" />
      <div class="ts-container ts-pagina ts-blog-conteudo">
        <Migalhas :migalhas="seo?.migalhas ?? [{ rotulo: 'Blog', href: rotas.blog() }]" />
        <div class="ts-blog-colunas">
          <div class="ts-artigo-pagina ts-blog-colunas__principal">
            <div v-if="artigo.resumoDoTexto" class="ts-artigo-pagina__resumo" data-resumo>
              <p class="ts-artigo-pagina__resumo-rotulo">Resumo do conteúdo</p>
              <p>{{ artigo.resumoDoTexto }}</p>
            </div>
            <BlocosDeTexto :blocos="partes.introducao" prefixo-id="intro" />
            <SumarioDoArtigo :itens="sumario" />
            <BlocosDeTexto :blocos="partes.resto" :ancoras="ancoras" prefixo-id="art" />
            <section
              v-if="artigo.produtosRelacionados.length"
              class="ts-blog-secao"
              aria-labelledby="t-pneus"
            >
              <h2 id="t-pneus" class="ts-blog__subtitulo">Pneus citados neste artigo</h2>
              <div class="ts-grade-produtos">
                <CardProduto
                  v-for="produto in artigo.produtosRelacionados"
                  :key="produto.id"
                  :produto="produto"
                  @comprar="comprarPorId"
                />
              </div>
            </section>
            <CompartilharArtigo :titulo="artigo.titulo" :url="enderecoDoArtigo" />
            <CardAutor :autor="artigo.autor" />
            <AvaliacoesDoArtigo
              :slug="artigo.slug"
              :href-privacidade="rotas.politica('privacidade')"
              :estado="avaliacoes.estado.value"
              :primeira="avaliacoes.primeira.value"
              :itens="avaliacoes.itens.value"
              :restantes="avaliacoes.restantes.value"
              :carregando-mais="avaliacoes.carregandoMais.value"
              :erro-ao-carregar-mais="avaliacoes.erroAoCarregarMais.value"
              @mais="avaliacoes.verMais"
              @tentar="avaliacoes.tentarDeNovo"
            />
            <NavegacaoEntreArtigos :artigos="artigo.relacionados" />
            <section
              class="ts-blog-secao ts-blog-faixa ts-blog-faixa--curta"
              aria-labelledby="t-busca"
            >
              <h2 id="t-busca" class="ts-blog-faixa__titulo">
                Encontre o pneu certo para o seu veículo
              </h2>
              <FiltroPneusCompacto :opcoes="opcoes" :estado="estadoDaBusca" @buscar="buscar" />
            </section>
          </div>
          <BarraLateralDoBlog
            :categorias="categorias.data.value ?? []"
            :atual="artigo.categoria.slug"
            :artigos="artigo.relacionados"
            titulo-dos-artigos="Posts relacionados"
            fixa
          />
        </div>
      </div>
    </article>
  </div>
</template>
