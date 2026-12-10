<script setup lang="ts">
import { computed } from 'vue'
import '~/assets/css/home.css'
import '~/assets/css/institucional.css'
import { useMetadados, useOrigemDoSite } from '~~/layers/shared'
import {
  blocosParaExibir,
  categoriasDasVitrines,
  linkDoWhatsapp,
  metadadosDaPaginaEmBlocos,
  useConteudo,
  useNavegacao,
  type BlocoDaPagina,
  type ErroDeConteudo,
  type PaginaEmBlocos,
  type PaginaNaoEncontrada,
} from '~~/layers/conteudo'
import { useBuscaPneu, useVitrines } from '~~/layers/catalogo'
import { useLojasDoSite, type EstadoDasLojasDaHome } from '~~/layers/lojas'
import { useResumoDaLoja } from '~~/layers/avaliacoes'
import { useCarrinho } from '~~/layers/carrinho'

// T-2105 · REQ-21-01, REQ-21-02, REQ-21-03, REQ-21-05, REQ-21-06, REQ-21-07: a landing page em
// blocos. O conteúdo (título, SEO e a lista ordenada de blocos) vem de `GET /paginas/{slug}`
// (Conteúdo), no servidor: o H1 e os textos vão no HTML. Cada bloco reaproveita um componente que
// já existe (banner e benefícios da Home, apresentação do Sobre nós, filtro de pneus, vitrine com
// `CardProduto`, marcas, `CartaoLoja`, faixa de avaliações, texto, acordeão, contato), e o que
// mostra dado de outro contexto é buscado aqui — a falha de um não derruba os outros (como na
// Home). Slug inexistente é 404; bloco de tipo desconhecido já
// ficou de fora no adaptador.
//
// `useNavegacao()` vem antes de qualquer `await` (reaproveita a busca do layout, como a Home).
const route = useRoute()
const slug = String(route.params.slug ?? '')

const { navegacao } = useNavegacao()
const { obterPaginaEmBlocos } = useConteudo()
const { comprar } = useCarrinho()

type Dados = { pagina: PaginaEmBlocos | null; erro: PaginaNaoEncontrada | ErroDeConteudo | null }

const busca = await useAsyncData<Dados>(`lp:${slug}`, async () => {
  const resultado = await obterPaginaEmBlocos(slug)
  return resultado.ok
    ? { pagina: resultado.valor, erro: null }
    : { pagina: null, erro: resultado.erro }
})

if (busca.data.value?.erro?.tipo === 'PaginaNaoEncontrada') {
  throw createError({ statusCode: 404, statusMessage: 'Página não encontrada' })
}

const pagina = computed(() => busca.data.value?.pagina ?? null)
const erro = computed<ErroDeConteudo | null>(() => {
  const valor = busca.data.value?.erro
  return valor && valor.tipo !== 'PaginaNaoEncontrada' ? valor : null
})
const blocos = computed<readonly BlocoDaPagina[]>(() =>
  pagina.value ? blocosParaExibir(pagina.value) : [],
)

// O que mostra dado de outro contexto é buscado no navegador. A busca de pneus, as lojas e a nota
// reaproveitam as chamadas que o layout já faz (mesmas chaves): nada a mais quando a página não as
// mostra. As vitrines dependem das categorias da página (e são refeitas se ela chegar depois de
// um "Tentar de novo").
const buscaDePneu = useBuscaPneu()
const vitrines = useVitrines(slug, () => (pagina.value ? categoriasDasVitrines(pagina.value) : []))
const lojasDoSite = useLojasDoSite()
const estadoDasLojas = computed<EstadoDasLojasDaHome>(() => {
  if (lojasDoSite.carregando.value) return 'carregando'
  if (lojasDoSite.erro.value) return 'erro'
  return lojasDoSite.lojas.value.length ? 'sucesso' : 'vazio'
})
const avaliacoes = useResumoDaLoja()

function comprarPorId(categoria: string, id: string): void {
  const produto = vitrines.daCategoria(categoria).itens.find((item) => item.id === id)
  if (produto) void comprar(produto)
}

const contato = computed(() => navegacao.value?.contato ?? null)
const hrefWhatsapp = computed(() => (contato.value ? linkDoWhatsapp(contato.value) : null))

function perguntas(bloco: Extract<BlocoDaPagina, { tipo: 'perguntas' }>) {
  return bloco.itens.map((item, indice) => ({
    id: `r${indice + 1}`,
    pergunta: item.pergunta,
    resposta: item.resposta,
  }))
}

const origem = useOrigemDoSite()
useMetadados(() => (pagina.value ? metadadosDaPaginaEmBlocos(pagina.value, origem) : null), {
  tituloPadrao: 'TireShop',
})
</script>

<template>
  <div>
    <template v-if="pagina">
      <template v-for="(bloco, indice) in blocos" :key="`${bloco.tipo}-${indice}`">
        <div v-if="bloco.tipo === 'banner'" class="ts-hero">
          <div class="ts-container ts-container--hero">
            <CarrosselBanners :banners="bloco.banners" />
          </div>
        </div>

        <SobreHero
          v-else-if="bloco.tipo === 'abertura'"
          :abertura="{ titulo: pagina.titulo, blocos: bloco.blocos, video: bloco.video }"
        />

        <section
          v-else-if="bloco.tipo === 'busca'"
          class="ts-container"
          aria-label="Busca de pneus"
        >
          <div class="ts-hero__filtro">
            <FiltroPneus
              :opcoes="buscaDePneu.opcoes.value"
              :estado="buscaDePneu.estado.value"
              :veiculos="buscaDePneu.veiculos.value"
              :estado-de-veiculos="buscaDePneu.estadoDeVeiculos.value"
              @buscar="buscaDePneu.buscar"
              @tentar-de-novo="buscaDePneu.tentarDeNovo"
              @carregar-veiculos="buscaDePneu.carregarVeiculos"
            />
          </div>
        </section>

        <VitrineOfertas
          v-else-if="bloco.tipo === 'vitrine'"
          :ancora="`vitrine-${indice}`"
          :titulo="bloco.titulo"
          :intro="bloco.texto"
          :href-todas="bloco.link?.href ?? null"
          :rotulo-todas="bloco.link?.rotulo"
          :estado="vitrines.daCategoria(bloco.categoria).estado"
          :produtos="vitrines.daCategoria(bloco.categoria).itens"
          :erro="vitrines.daCategoria(bloco.categoria).erro"
          @comprar="comprarPorId(bloco.categoria, $event)"
          @tentar-de-novo="vitrines.tentarDeNovo()"
        />

        <BlocoBeneficios
          v-else-if="bloco.tipo === 'beneficios'"
          :titulo="bloco.titulo"
          :itens="bloco.itens"
        />

        <CarrosselMarcas v-else-if="bloco.tipo === 'marcas'" :marcas="navegacao?.marcas ?? []" />

        <LojasDaHome
          v-else-if="bloco.tipo === 'lojas'"
          :lojas="lojasDoSite.lojas.value"
          :estado="estadoDasLojas"
        />

        <template v-else-if="bloco.tipo === 'avaliacoes'">
          <section
            v-if="avaliacoes.estado.value === 'carregando'"
            class="ts-secao"
            :aria-labelledby="`lp-t-${indice}`"
            aria-busy="true"
          >
            <div class="ts-container">
              <div class="ts-secao__cabeca">
                <h2 :id="`lp-t-${indice}`" class="ts-secao__titulo">O que dizem os clientes</h2>
              </div>
              <div class="ts-reputacao">
                <Esqueleto largura="100%" :altura="220" />
                <Esqueleto largura="100%" :altura="220" />
              </div>
            </div>
          </section>
          <FaixaAvaliacoes
            v-else-if="avaliacoes.estado.value === 'sucesso' && avaliacoes.resumo.value"
            :resumo="avaliacoes.resumo.value"
          />
        </template>

        <section
          v-else-if="bloco.tipo === 'texto'"
          class="ts-secao"
          :aria-labelledby="`lp-t-${indice}`"
        >
          <div class="ts-container">
            <h2 :id="`lp-t-${indice}`" class="ts-secao__titulo">{{ bloco.titulo }}</h2>
            <BlocosDeTexto :blocos="bloco.blocos" :prefixo-id="`lp-${indice}`" />
          </div>
        </section>

        <section
          v-else-if="bloco.tipo === 'textoDeApoio'"
          class="ts-secao ts-secao--cinza"
          :aria-label="bloco.titulo"
        >
          <div class="ts-container">
            <TextoDeApoio
              :titulo="bloco.titulo"
              nivel-titulo="h2"
              :corpo="bloco.html"
              :imagem="bloco.imagem ?? undefined"
            />
          </div>
        </section>

        <section
          v-else-if="bloco.tipo === 'perguntas' && bloco.itens.length"
          class="ts-secao"
          :aria-labelledby="`lp-t-${indice}`"
        >
          <div class="ts-container ts-faq-grade">
            <div class="ts-faq-grade__lado">
              <h2 :id="`lp-t-${indice}`" class="ts-secao__titulo">{{ bloco.titulo }}</h2>
              <p>Não achou a resposta? Fale com a gente pelo WhatsApp.</p>
              <a v-if="hrefWhatsapp && contato" class="ts-btn ts-btn--whatsapp" :href="hrefWhatsapp"
                ><Icone nome="whatsapp" />{{ contato.telefone }}</a
              >
            </div>
            <Acordeao :itens="perguntas(bloco)" :prefixo-id="`lp-faq-${indice}`" />
          </div>
        </section>

        <div v-else-if="bloco.tipo === 'contato'" class="ts-container ts-pagina">
          <BlocoContato :titulo="bloco.titulo" :texto="bloco.html" :contato="contato" />
        </div>
      </template>
    </template>
    <div v-else-if="erro" class="ts-container ts-pagina">
      <EstadoDeErro :erro="erro" @tentar="busca.refresh()" />
    </div>
  </div>
</template>
