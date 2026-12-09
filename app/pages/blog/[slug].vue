<script setup lang="ts">
import { computed, onMounted } from 'vue'
import '~/assets/css/blog.css'
import '~/assets/css/formularios.css'
import '~/assets/css/institucional.css'
import { formatarData, rotas, useMedicao, useMetadados, useOrigemDoSite } from '~~/layers/shared'
import { useBuscaPneu } from '~~/layers/catalogo'
import { useCarrinho } from '~~/layers/carrinho'
import {
  metadadosDoArtigo,
  dividirCorpoNaIntroducao,
  minutosDeLeitura,
  sumarioDe,
  useAvaliacoesDoArtigo,
  useBlog,
  type Artigo,
  type ErroDoBlog,
} from '~~/layers/blog'

// T-1621 · REQ-16-03, REQ-16-05, REQ-16-06 (wireframe P30): o artigo. Artigo e avaliações são
// buscas separadas, no servidor: as avaliações podem falhar sem levar o texto junto. Os pneus
// citados usam o card do catálogo; quem junta com o carrinho é a página.
const route = useRoute()
const slug = String(route.params.slug ?? '')
const { obterArtigo } = useBlog()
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

await Promise.all([busca, avaliacoes.pronto])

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
const media = computed(() => avaliacoes.primeira.value?.resumo)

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
const seo = computed(() =>
  artigo.value ? metadadosDoArtigo(artigo.value, avaliacoes.primeira.value, origem) : null,
)
useMetadados(() => seo.value?.metadados, { tituloPadrao: 'Blog | TireShop' })
</script>

<template>
  <div class="ts-container ts-pagina">
    <Migalhas :migalhas="seo?.migalhas ?? [{ rotulo: 'Blog', href: rotas.blog() }]" />
    <div v-if="busca.data.value?.erro" class="ts-artigo-pagina">
      <EstadoDeErro :erro="busca.data.value.erro" @tentar="busca.refresh()" />
    </div>
    <article v-if="artigo" class="ts-artigo-pagina">
      <header class="ts-artigo-pagina__cabeca">
        <NuxtLink
          class="ts-artigo-pagina__categoria"
          :to="rotas.blogCategoria(artigo.categoria.slug)"
        >
          {{ artigo.categoria.nome }}
        </NuxtLink>
        <h1>{{ artigo.titulo }}</h1>
        <p v-if="artigo.linhaDeApoio" class="ts-artigo-pagina__apoio">{{ artigo.linhaDeApoio }}</p>
        <p class="ts-artigo-pagina__assinatura">
          <span>
            Por
            <NuxtLink :to="rotas.blogAutor(artigo.autor.slug)">{{ artigo.autor.nome }}</NuxtLink>
          </span>
          <span>
            Publicado em
            <time :datetime="artigo.publicadoEm">{{
              formatarData(artigo.publicadoEm, { ano: true })
            }}</time>
          </span>
          <span v-if="artigo.atualizadoEm !== artigo.publicadoEm">
            Atualizado em
            <time :datetime="artigo.atualizadoEm">{{
              formatarData(artigo.atualizadoEm, { ano: true })
            }}</time>
          </span>
          <span>{{ minutosDeLeitura(artigo.corpo) }} min de leitura</span>
          <a v-if="media?.media" href="#avaliacoes">
            Nota {{ media.media.toLocaleString('pt-BR') }} de 5 ({{ media.total }})
          </a>
        </p>
        <p v-if="artigo.resumoDoTexto" class="ts-artigo-pagina__resumo" data-resumo>
          {{ artigo.resumoDoTexto }}
        </p>
      </header>
      <img
        class="ts-artigo-pagina__capa"
        :src="artigo.imagem.src"
        :width="artigo.imagem.largura"
        :height="artigo.imagem.altura"
        :alt="artigo.imagem.alt"
        fetchpriority="high"
      />
      <BlocosDeTexto :blocos="partes.introducao" prefixo-id="intro" />
      <SumarioDoArtigo :itens="sumario" />
      <BlocosDeTexto :blocos="partes.resto" :ancoras="ancoras" prefixo-id="art" />
      <CardAutor :autor="artigo.autor" />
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
      <section v-if="artigo.relacionados.length" class="ts-blog-secao" aria-labelledby="t-continue">
        <h2 id="t-continue" class="ts-blog__subtitulo">Continue lendo</h2>
        <ul class="ts-blog-grade">
          <li v-for="outro in artigo.relacionados" :key="outro.slug">
            <CardArtigo :artigo="outro" />
          </li>
        </ul>
      </section>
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
      <section class="ts-blog-secao" aria-labelledby="t-busca">
        <h2 id="t-busca" class="ts-blog__subtitulo">Encontre o pneu certo para o seu veículo</h2>
        <FiltroPneusCompacto :opcoes="opcoes" :estado="estadoDaBusca" @buscar="buscar" />
      </section>
    </article>
  </div>
</template>
