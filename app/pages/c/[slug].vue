<script setup lang="ts">
import { computed, ref } from 'vue'
import '~/assets/css/catalogo.css'
import { HtmlSeguro, Slug, useMetadados, useOrigemDoSite } from '~~/layers/shared'
import { iconeDoDepartamento, linkDoWhatsapp, useNavegacao } from '~~/layers/conteudo'
import {
  abaInicialDaBusca,
  filtroInicial,
  metadadosDaCategoria,
  useBuscaPneu,
  useCatalogo,
  useListagem,
  useMedicaoDaLista,
  type Categoria,
} from '~~/layers/catalogo'
import { useCarrinho } from '~~/layers/carrinho'

// T-0316 · REQ-03-01, REQ-03-02, REQ-03-10, REQ-03-12, REQ-03-13, REQ-03-14, REQ-03-16: a página
// da categoria — topo, facetas, vitrine e paginação. Slug inválido ou categoria inexistente
// (`CategoriaNaoEncontrada`) vira 404 (`app/error.vue` já trata, T-0213): mesmo idioma de
// qualquer página de contexto que recebe `NaoEncontrado` de um caso de uso.
const route = useRoute()
const parametro = route.params.slug as string

// T-1432: antes de qualquer `await`, para reaproveitar a busca de `/navegacao` do layout (o mesmo
// cuidado da Home).
const { navegacao } = useNavegacao()
const { obterCategoria } = useCatalogo()

const { data: categoria } = await useAsyncData<Categoria | null>(
  `categoria:${parametro}`,
  async () => {
    const slug = Slug.de(parametro)
    if (!slug.ok) return null
    const resultado = await obterCategoria(slug.valor)
    return resultado.ok ? resultado.valor : null
  },
)

if (!categoria.value) {
  throw createError({ statusCode: 404, statusMessage: 'Categoria não encontrada' })
}
const categoriaResolvida: Categoria = categoria.value

const { criterio, lista, erro, estado, alternar, ordenar, irParaPagina, limpar, tentarDeNovo } =
  useListagem(parametro)

// T-0512 · REQ-05-08, REQ-05-09: o lugar reservado pela T-0316 (`.ts-categoria__hero`, sem a
// arte — `Categoria` ainda não mapeia ela). `filtroInicial`/`abaInicialDaBusca` (T-0512/T-0307)
// derivam a medida/aro pré-selecionado do próprio slug — a categoria já diz isso, sem precisar
// de outro campo no contrato. `useBuscaPneu` repete a mesma chamada do layout padrão (T-0511):
// como ele é quem decide, por rota, que esta página busca sem `lazy` (as opções já resolvidas
// no HTML do servidor), esta chamada só lê o que já chegou — não dispara uma segunda busca.
const {
  opcoes: opcoesDeMedida,
  estado: estadoDaBusca,
  veiculos,
  estadoDeVeiculos,
  buscar: buscarPneu,
  tentarDeNovo: tentarDeNovoDaBusca,
  carregarVeiculos,
} = useBuscaPneu()
const inicialDaBusca = filtroInicial(categoriaResolvida)
const abaInicial = abaInicialDaBusca(categoriaResolvida)

// T-0612 · REQ-06-08: o `CardProduto` não importa o Carrinho — emite o id, e é a página que acha
// o produto na lista e chama o `comprar` de `useCarrinho` (o mesmo de PDP e Comparar).
const { comprar } = useCarrinho()

const { aoEscolher } = useMedicaoDaLista(`categoria:${parametro}`, () => lista.value?.itens ?? [])

function comprarPorId(id: string): void {
  const produto = lista.value?.itens.find((item) => item.id === id)
  if (produto) void comprar(produto)
}

// T-1432 · REQ-14-02 (REQ-03-13): o ícone do H1 e o FAQ da categoria, com o WhatsApp ao lado
// (como no protótipo). Resposta com HTML fora da lista branca não entra na tela.
const iconeDaCategoria = categoriaResolvida.departamento
  ? iconeDoDepartamento(categoriaResolvida.departamento.icone)
  : undefined
const perguntas = categoriaResolvida.faq.flatMap((item, indice) => {
  const resposta = HtmlSeguro.criar(item.respostaHtml)
  return resposta.ok
    ? [{ id: `r${indice + 1}`, pergunta: item.pergunta, resposta: resposta.valor }]
    : []
})
const contato = computed(() => navegacao.value?.contato ?? null)

function hrefDaPagina(pagina: number): string {
  return `?${criterio.value.irParaPagina(pagina).paraQuery().toString()}`
}

const painelAberto = ref(false)
const focoNoPainel = ref<'ordenacao' | undefined>(undefined)

function abrirFiltros(): void {
  focoNoPainel.value = undefined
  painelAberto.value = true
}

function abrirOrdenacao(): void {
  focoNoPainel.value = 'ordenacao'
  painelAberto.value = true
}

// T-0318 · REQ-03-15: a ordem nunca conta pra canônica (variações de ordenação da mesma lista
// contam como a mesma página, pro buscador); filtro marcado vira `noindex`.
const origem = useOrigemDoSite()

// T-1506 · REQ-15-02: a marca está no menu mesmo sem pneu no catálogo.
const semPneusDaMarca = computed(
  () =>
    categoriaResolvida.tipo === 'marca' && estado.value === 'vazio' && !criterio.value.temFiltro(),
)
const nomeDaMarcaSemPneus = computed(() =>
  semPneusDaMarca.value ? categoriaResolvida.migalhas.at(-1)?.rotulo : undefined,
)
const metadados = computed(() =>
  metadadosDaCategoria(categoriaResolvida, criterio.value, origem, {
    semProdutos: semPneusDaMarca.value,
  }),
)

useMetadados(() => metadados.value)
</script>

<template>
  <div>
    <div class="ts-container ts-pagina ts-categoria">
      <TopoCategoria
        :categoria="categoriaResolvida"
        :total="lista?.paginacao.total ?? 0"
        :pagina="lista?.paginacao.pagina ?? 1"
        :total-paginas="lista?.paginacao.totalPaginas ?? 1"
        :icone="iconeDaCategoria"
      />
      <div class="ts-categoria__hero">
        <ArteCategoria v-if="categoriaResolvida.arte" :arte="categoriaResolvida.arte" />
        <div class="ts-categoria__filtro">
          <FiltroPneus
            :opcoes="opcoesDeMedida"
            :estado="estadoDaBusca"
            :veiculos="veiculos"
            :estado-de-veiculos="estadoDeVeiculos"
            :inicial="inicialDaBusca"
            :aba-inicial="abaInicial"
            @buscar="buscarPneu"
            @tentar-de-novo="tentarDeNovoDaBusca"
            @carregar-veiculos="carregarVeiculos"
          />
        </div>
      </div>
      <div class="ts-categoria__layout">
        <aside class="ts-categoria__lateral" aria-label="Filtros">
          <FacetasListagem
            :facetas="lista?.facetas ?? []"
            :criterio="criterio"
            @alternar="alternar"
            @limpar="limpar"
          />
        </aside>
        <div class="ts-categoria__principal">
          <OrdenacaoListagem
            v-if="lista"
            :ordenacoes="lista.ordenacoes"
            :ordem-atual="criterio.ordem"
            @ordenar="ordenar"
          />
          <div @click.capture="aoEscolher">
            <VitrineProdutos
              :estado="estado"
              :lista="lista"
              :erro="erro"
              :marca-sem-produtos="nomeDaMarcaSemPneus"
              :href-do-whatsapp="contato ? linkDoWhatsapp(contato) : undefined"
              @comprar="comprarPorId"
              @tentar="tentarDeNovo"
              @limpar="limpar"
            />
          </div>
          <Paginacao
            v-if="estado === 'sucesso' && lista"
            :pagina-atual="lista.paginacao.pagina"
            :total-paginas="lista.paginacao.totalPaginas"
            :href="hrefDaPagina"
            @ir="irParaPagina"
          />
        </div>
      </div>
      <BarraFiltrosCelular
        :numero-de-filtros="criterio.facetas.size"
        @abrir-filtros="abrirFiltros"
        @abrir-ordenacao="abrirOrdenacao"
      />
      <PainelFiltrosCelular
        :aberto="painelAberto"
        :facetas="lista?.facetas ?? []"
        :criterio="criterio"
        :ordenacoes="lista?.ordenacoes ?? []"
        :total="lista?.paginacao.total ?? 0"
        :foco="focoNoPainel"
        @fechar="painelAberto = false"
        @alternar="alternar"
        @ordenar="ordenar"
        @limpar="limpar"
      />
    </div>
    <section
      v-if="categoriaResolvida.textoApoio"
      class="ts-secao ts-secao--cinza"
      aria-label="O que saber antes de comprar"
    >
      <div class="ts-container">
        <TextoDeApoio
          :titulo="categoriaResolvida.textoApoio.titulo ?? categoriaResolvida.titulo"
          nivel-titulo="h2"
          :corpo="categoriaResolvida.textoApoio.html"
        />
      </div>
    </section>
    <section v-if="perguntas.length" id="faq" class="ts-secao" aria-labelledby="t-faq">
      <div class="ts-container ts-faq-grade">
        <div class="ts-faq-grade__lado">
          <h2 id="t-faq" class="ts-secao__titulo">Perguntas frequentes</h2>
          <p>Não achou a resposta? Fale com a gente pelo WhatsApp.</p>
          <a v-if="contato" class="ts-btn ts-btn--whatsapp" :href="linkDoWhatsapp(contato)"
            ><Icone nome="whatsapp" />{{ contato.telefone }}</a
          >
        </div>
        <Acordeao :itens="perguntas" prefixo-id="faq" />
      </div>
    </section>
  </div>
</template>
