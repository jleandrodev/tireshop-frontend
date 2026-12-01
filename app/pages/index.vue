<script setup lang="ts">
import { computed } from 'vue'
import '~/assets/css/home.css'
import { Imagem, rotas } from '~~/layers/shared'
import {
  linkDoWhatsapp,
  metadadosDaHome,
  useNavegacao,
  usePaginaInicial,
  type PaginaInicial,
} from '~~/layers/conteudo'
import { useBuscaPneu, useOfertas } from '~~/layers/catalogo'
import { LojasDaHome, useLojasDaHome } from '~~/layers/lojas'
import { useResumoDaLoja } from '~~/layers/avaliacoes'
import { useCarrinho } from '~~/layers/carrinho'

// T-0913 · REQ-09-03, REQ-09-10, REQ-09-13, REQ-09-14, REQ-09-15, REQ-09-16, REQ-09-18: a Home é
// uma página de composição — cada bloco vem do seu contexto, pela API pública dele, e só aqui eles
// se juntam (nenhum contexto importa o outro; docs/domain/context-map.md). Ordem do protótipo
// validado ("Home C"): banner e filtro, ofertas, benefícios, lojas, departamentos, entrega, marcas,
// avaliações, segurança, blog, texto de apoio e perguntas.
//
// O que precisa estar no HTML do servidor (H1, banners, blocos editoriais, metadados) vem de
// `GET /home` (Conteúdo), buscado no servidor; sem ele não há H1 nem metadados, então a página
// cai na tela de erro (spec 09, seção 5). Ofertas (Catálogo), lojas (Lojas) e a faixa de
// avaliações (Avaliações) são buscadas no navegador, cada uma na própria chamada, com espaço
// reservado (esqueletos) enquanto carregam: a falha ou a demora de uma não segura nem derruba as
// outras (REQ-09-16). Departamentos, marcas e o WhatsApp vêm da navegação que o layout já buscou.
//
// `useNavegacao()` vem antes de qualquer `await`: a busca dele, com a chave fixa `navegacao`,
// reaproveita a que o cabeçalho e o rodapé já dispararam (`dedupe: 'defer'`) — "uma única chamada
// a /navegacao" (tests/e2e/layout.spec.ts).
const { navegacao } = useNavegacao()
const ofertas = useOfertas()
const lojas = useLojasDaHome()
const avaliacoes = useResumoDaLoja()
const { comprar } = useCarrinho()

// O filtro da primeira dobra é o mesmo da categoria (módulo 05). O layout padrão decide, por rota,
// que aqui as opções de medida chegam no navegador (`lazy`): esta chamada só lê o que já existe.
const {
  opcoes: opcoesDeMedida,
  estado: estadoDaBusca,
  veiculos,
  estadoDeVeiculos,
  buscar: buscarPneu,
  tentarDeNovo: tentarDeNovoDaBusca,
  carregarVeiculos,
} = useBuscaPneu()

const { pagina: paginaInicial, pronto } = usePaginaInicial()
await pronto
if (!paginaInicial.value) {
  throw createError({
    statusCode: 500,
    statusMessage: 'Não foi possível carregar a página inicial',
  })
}
const pagina = computed<PaginaInicial>(() => paginaInicial.value as PaginaInicial)

// T-0612 · REQ-06-08: o card emite o código; a página acha o produto e chama o Carrinho.
function comprarPorId(id: string): void {
  const produto = ofertas.itens.value.find((item) => item.id === id)
  if (produto) void comprar(produto)
}

const contato = computed(() => navegacao.value?.contato ?? null)
const hrefWhatsapp = computed(() => (contato.value ? linkDoWhatsapp(contato.value) : null))

// Destinos que o contrato de `/home` não traz (Pendências do módulo 09): "Ver todas as promoções"
// leva aos pneus para carros, como no protótipo; "Ver todos os artigos", ao índice do blog atual,
// tirado do link do primeiro artigo.
const hrefTodasAsPromocoes = rotas.categoria('pneus-para-carros')
const hrefDoBlog = computed(() => {
  const primeiro = pagina.value.blog[0]
  return primeiro ? new URL('.', primeiro.href).toString() : null
})

// A imagem ao lado do texto de apoio é um arquivo fixo (não vem da API; ver Pendências).
const imagemDoTextoDeApoio = (() => {
  const imagem = Imagem.de({
    src: '/img/banners/seo-q@1x.webp',
    largura: 560,
    altura: 560,
    alt: '',
  })
  return imagem.ok ? imagem.valor : undefined
})()

const perguntas = computed(() =>
  pagina.value.faq.map((item, indice) => ({
    id: `r${indice + 1}`,
    pergunta: item.pergunta,
    resposta: item.resposta,
  })),
)

// T-0914 · REQ-09-17: título, descrição, canônica `/` e `FAQPage`, no HTML do servidor.
const origem = useRequestURL().origin
const metadados = computed(() => metadadosDaHome(pagina.value, origem))

useSeoMeta({
  title: () => metadados.value.titulo,
  description: () => metadados.value.descricao,
  robots: () => metadados.value.robots,
})
useHead({
  link: [{ rel: 'canonical', href: () => metadados.value.canonica }],
  script: () =>
    metadados.value.jsonLd.map((bloco) => ({
      type: 'application/ld+json',
      innerHTML: JSON.stringify(bloco),
    })),
})
</script>

<template>
  <div class="ts-home">
    <div class="ts-hero ts-hero--c">
      <div class="ts-container ts-container--hero">
        <div class="ts-hero__grade">
          <CarrosselBanners :banners="pagina.banners" />
          <div class="ts-hero__filtro">
            <FiltroPneus
              :opcoes="opcoesDeMedida"
              :estado="estadoDaBusca"
              :veiculos="veiculos"
              :estado-de-veiculos="estadoDeVeiculos"
              @buscar="buscarPneu"
              @tentar-de-novo="tentarDeNovoDaBusca"
              @carregar-veiculos="carregarVeiculos"
            />
          </div>
        </div>
      </div>
    </div>

    <VitrineOfertas
      :estado="ofertas.estado.value"
      :produtos="ofertas.itens.value"
      :erro="ofertas.erro.value"
      :href-todas="hrefTodasAsPromocoes"
      @comprar="comprarPorId"
      @tentar-de-novo="ofertas.tentarDeNovo()"
    />

    <BlocoBeneficios :itens="pagina.beneficios" />

    <LojasDaHome :lojas="lojas.lojas.value" :estado="lojas.estado.value" />

    <GradeDepartamentos :departamentos="navegacao?.departamentos ?? []" />

    <BlocoEntrega :opcoes="pagina.entrega" />

    <CarrosselMarcas :marcas="navegacao?.marcas ?? []" />

    <!-- REQ-09-10: a faixa de avaliações é a seção desta página (o lugar "faixa" do layout fica vazio
       aqui). Carregando: a nota e os depoimentos reservados; falha ou sem avaliações: some. -->
    <section
      v-if="avaliacoes.estado.value === 'carregando'"
      id="avaliacoes"
      class="ts-secao"
      aria-labelledby="t-aval"
      aria-busy="true"
    >
      <div class="ts-container">
        <div class="ts-secao__cabeca">
          <h2 id="t-aval" class="ts-secao__titulo">O que dizem os clientes</h2>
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

    <BlocoSeguranca :itens="pagina.seguranca" :href-whatsapp="hrefWhatsapp" />

    <BlogDaHome :artigos="pagina.blog" :href-todos="hrefDoBlog" />

    <section class="ts-secao ts-secao--cinza" aria-label="Sobre a TireShop">
      <div class="ts-container">
        <TextoDeApoio
          :titulo="pagina.textoApoio.titulo"
          nivel-titulo="h1"
          :corpo="pagina.textoApoio.html"
          :imagem="imagemDoTextoDeApoio"
        />
      </div>
    </section>

    <section v-if="perguntas.length" id="faq" class="ts-secao" aria-labelledby="t-faq">
      <div class="ts-container ts-faq-grade">
        <div class="ts-faq-grade__lado">
          <h2 id="t-faq" class="ts-secao__titulo">Perguntas frequentes</h2>
          <p>Não achou a resposta? Fale com a gente pelo WhatsApp.</p>
          <a v-if="hrefWhatsapp && contato" class="ts-btn ts-btn--whatsapp" :href="hrefWhatsapp"
            ><Icone nome="whatsapp" />{{ contato.telefone }}</a
          >
        </div>
        <Acordeao :itens="perguntas" prefixo-id="faq" />
      </div>
    </section>
  </div>
</template>
