<script setup lang="ts">
import { computed } from 'vue'
import '~/assets/css/comparar.css'
import { rotas } from '~~/layers/shared'
import {
  MIGALHAS_DO_COMPARAR,
  metadadosDoComparar,
  useBuscaPneu,
  useComparacao,
} from '~~/layers/catalogo'
import { useCarrinho } from '~~/layers/carrinho'

// T-0814 · REQ-08-02, REQ-08-10, REQ-08-12, REQ-08-14, REQ-08-16, REQ-08-17: a página Comparar.
// Fina: `useComparacao` (Catálogo) mantém escolha, URL, sessão, tabela e seletor; a página compõe
// o filtro compacto, as migalhas, o seletor, a tabela e o "Para decidir", e liga o Comprar de cada
// coluna ao `comprar` do Carrinho (o mesmo do card e da página de produto: 1 unidade, abre o
// minicart). Com `?p` na URL, a tabela já sai no HTML do servidor. Sem banner e sem a faixa de
// avaliações (o lugar `faixa` do layout fica vazio).
const comparar = await useComparacao()
const {
  escolhidos,
  estaCheia,
  produtos,
  linhas,
  melhores,
  iguais,
  avisoDeMedidas,
  resumo,
  estado,
  atualizando,
  erro,
  filtro,
  candidatos,
  opcoes: opcoesDoSeletor,
  estadoDaLista,
  erroDaLista,
} = comparar

const { opcoes, estado: estadoDaBusca, buscar } = useBuscaPneu()
const { comprar } = useCarrinho()

function comprarPorId(id: string): void {
  const produto = produtos.value.find((item) => item.id === id)
  if (produto) void comprar(produto.resumo())
}

const route = useRoute()
const origem = useRequestURL().origin
const metadados = computed(() =>
  metadadosDoComparar({ origem, comEscolha: route.query.p !== undefined }),
)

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
  <div>
    <FiltroPneusCompacto :opcoes="opcoes" :estado="estadoDaBusca" @buscar="buscar" />
    <div class="ts-container ts-pagina ts-comparar">
      <Migalhas :migalhas="MIGALHAS_DO_COMPARAR" />
      <header class="ts-comparar__cabeca">
        <h1>Comparar pneus</h1>
        <p>
          Veja a diferença real entre os pneus: preço final, etiqueta do INMETRO, índices e
          avaliações. Compare de 2 a 4 pneus da mesma medida.
        </p>
      </header>

      <SeletorDeComparacao
        :filtro="filtro"
        :opcoes="opcoesDoSeletor"
        :candidatos="candidatos"
        :estado="estadoDaLista"
        :erro="erroDaLista"
        :escolhidos="escolhidos"
        :cheia="estaCheia"
        @filtrar="comparar.filtrar"
        @alternar="comparar.alternar"
        @remover="comparar.remover"
        @limpar="comparar.limpar"
        @tentar="comparar.tentarDeNovoDaLista"
      />

      <p class="ts-comparar__aviso" role="status" :hidden="!avisoDeMedidas">
        {{ avisoDeMedidas }}
      </p>

      <div v-if="estado === 'vazio'" class="ts-comparar__vazio">
        <p><strong>Escolha pelo menos 2 pneus para comparar.</strong></p>
        <p>Marque os pneus na lista acima.</p>
        <a class="ts-btn ts-btn--acao" :href="rotas.categoria('pneus-para-carros')"
          >Voltar à listagem de pneus</a
        >
      </div>
      <div v-else-if="estado === 'erro' && erro" class="ts-comparar__erro">
        <EstadoDeErro :erro="erro" @tentar="comparar.tentarDeNovo" />
      </div>
      <div v-else-if="estado === 'carregando'" class="ts-comparar__rolagem" aria-busy="true">
        <Esqueleto largura="100%" :altura="640" />
      </div>
      <template v-else>
        <TabelaComparativa
          :produtos="produtos"
          :linhas="linhas"
          :melhores="melhores"
          :iguais="iguais"
          :atualizando="atualizando"
          @remover="comparar.remover"
          @comprar="comprarPorId"
        />
        <ResumoComparacao :resumo="resumo" />
      </template>
    </div>
  </div>
</template>
