<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from 'vue'
import '~/assets/css/catalogo.css'
import '~/assets/css/carrinho.css'
import { linkDoWhatsapp, rotas } from '~~/layers/shared'
import { AVISO_DE_REMOCAO, useCarrinho } from '~~/layers/carrinho'
import { useBuscaPneu } from '~~/layers/catalogo'
import { useNavegacao } from '~~/layers/conteudo'
import type { SimulacaoDeFrete } from '~~/layers/entrega'

// T-1443..T-1445 · REQ-14-13..REQ-14-15 (P07): a página do carrinho. Fina: o Carrinho dá os itens
// e os totais (da API; nada é somado aqui), a Entrega simula o frete do carrinho inteiro, o
// Catálogo dá a busca do estado vazio. O carrinho é lido no navegador: o HTML do servidor nunca
// traz o carrinho de ninguém. Fora do índice e do sitemap.
useCabecaPrivada('Seu carrinho', rotas.carrinho())

const {
  carrinho,
  estado,
  erro,
  atualizando,
  quantidade,
  aviso,
  alterar,
  remover,
  carregar,
  iniciarPagamento,
  verCarrinho,
} = useCarrinho()

// T-1710: `view_cart` quando o carrinho aparece na tela, uma vez por visita à página.
onMounted(() => {
  const parar = watch(
    () => estado.value === 'sucesso' && !carrinho.value.estaVazio(),
    (visivel) => {
      if (!visivel) return
      verCarrinho()
      void nextTick(() => parar())
    },
    { immediate: true },
  )
})

const carregando = computed(() => estado.value === 'ocioso' || estado.value === 'carregando')
const falhou = computed(() => estado.value === 'erro')
const vazio = computed(() => !carregando.value && !falhou.value && carrinho.value.estaVazio())
const comItens = computed(() => !carregando.value && !falhou.value && !vazio.value)
const totais = computed(() => carrinho.value.totais())
const itensDoFrete = computed(() =>
  carrinho.value
    .itens()
    .map((item) => ({ produtoId: item.produto.id, quantidade: item.quantidade })),
)

const simulacao = ref<SimulacaoDeFrete | null>(null)
const A_CONFIRMAR = 'Frete a confirmar no pagamento'
const frete = computed(() =>
  simulacao.value
    ? { valor: simulacao.value.textoDoFrete(A_CONFIRMAR), prazo: simulacao.value.prazo.texto() }
    : null,
)

const { navegacao } = useNavegacao()
const hrefWhatsapp = computed(() =>
  navegacao.value ? linkDoWhatsapp(navegacao.value.contato.whatsapp) : undefined,
)

const urlDoCheckout = String(useRuntimeConfig().public.urlDoCheckout ?? '')
const resumo = useTemplateRef<{ finalizar: () => Promise<void> }>('resumo')

const titulo = useTemplateRef<HTMLElement>('titulo')
// A linha removida leva o foco embora: ele volta ao título.
async function aoRemover(produtoId: string): Promise<void> {
  void remover(produtoId)
  await nextTick()
  titulo.value?.focus()
}

const {
  opcoes,
  estado: estadoDaBusca,
  veiculos,
  estadoDeVeiculos,
  buscar,
  tentarDeNovo,
  carregarVeiculos,
} = useBuscaPneu({ lazy: true })

useHead({ bodyAttrs: { class: computed(() => (comItens.value ? 'ts-tem-barra' : '')) } })

const ETAPAS = ['Carrinho', 'Identificação', 'Entrega', 'Pagamento']
</script>

<template>
  <div class="ts-container ts-pagina ts-carrinho">
    <Migalhas :migalhas="[{ rotulo: 'Carrinho', href: null }]" />
    <ol class="ts-etapas" aria-label="Etapas da compra">
      <li
        v-for="(etapa, indice) in ETAPAS"
        :key="etapa"
        :aria-current="indice === 0 ? 'step' : undefined"
      >
        <span class="ts-etapas__numero">{{ indice + 1 }}</span>{{ etapa }}
      </li>
    </ol>
    <h1 ref="titulo" tabindex="-1">Seu carrinho</h1>

    <p class="ts-sr-only" role="status">{{ aviso === AVISO_DE_REMOCAO ? aviso : '' }}</p>
    <p v-if="erro && !falhou" class="ts-carrinho__erro" role="alert">{{ erro }}</p>

    <div v-if="carregando" class="ts-carrinho__grade" data-estado="carregando">
      <div class="ts-carrinho__esqueletos">
        <Esqueleto largura="100%" :altura="144" />
        <Esqueleto largura="100%" :altura="144" />
      </div>
      <Esqueleto largura="100%" :altura="320" />
    </div>

    <div v-else-if="falhou" class="ts-carrinho__falha" role="alert">
      <h2>Não foi possível carregar o carrinho</h2>
      <p>Seus pneus continuam guardados. Tente de novo em instantes.</p>
      <button type="button" class="ts-btn ts-btn--ink" @click="carregar">Tentar de novo</button>
    </div>

    <template v-else-if="vazio">
      <div class="ts-carrinho__vazio">
        <h2>Seu carrinho está vazio</h2>
        <p>Escolha a largura, a altura e o aro e veja os pneus que servem no seu carro.</p>
        <a v-if="hrefWhatsapp" class="ts-btn ts-btn--whatsapp" :href="hrefWhatsapp">
          <Icone nome="whatsapp" />Falar no WhatsApp
        </a>
      </div>
      <FiltroPneus
        :opcoes="opcoes"
        :estado="estadoDaBusca"
        :veiculos="veiculos"
        :estado-de-veiculos="estadoDeVeiculos"
        @buscar="buscar"
        @tentar-de-novo="tentarDeNovo"
        @carregar-veiculos="carregarVeiculos"
      />
    </template>

    <template v-else>
      <p class="ts-carrinho__lead">Confira a medida, o valor final e quando chega, e finalize.</p>
      <div class="ts-carrinho__grade">
        <div class="ts-carrinho__principal">
          <section aria-labelledby="t-itens">
            <h2 id="t-itens" class="ts-sr-only">Pneus no carrinho</h2>
            <ul class="ts-carrinho__itens">
              <LinhaDoCarrinho
                v-for="item in carrinho.itens()"
                :key="item.produto.id"
                :item="item"
                @alterar="alterar(item.produto.id, $event)"
                @remover="aoRemover(item.produto.id)"
              />
            </ul>
          </section>
          <section class="ts-carrinho__frete" aria-label="Entrega">
            <SimuladorFrete
              :itens="itensDoFrete"
              :texto-a-calcular="A_CONFIRMAR"
              :href-prazo-de-entrega="rotas.politica('prazo-de-entrega')"
              @calculado="simulacao = $event"
            />
          </section>
          <ul class="ts-carrinho__ajuda">
            <li>
              <NuxtLink :to="rotas.politica('trocas-e-devolucoes')">
                <Icone nome="package" />Trocas e devoluções
              </NuxtLink>
            </li>
            <li>
              <NuxtLink :to="rotas.politica('garantia')">
                <Icone nome="shield-check" />Garantia
              </NuxtLink>
            </li>
            <li v-if="hrefWhatsapp">
              <a :href="hrefWhatsapp"><Icone nome="whatsapp" />Tirar dúvida no WhatsApp</a>
            </li>
          </ul>
        </div>
        <div class="ts-carrinho__lateral">
          <ResumoDoCarrinho
            ref="resumo"
            :totais="totais"
            :quantidade="quantidade"
            :frete="frete"
            :url-do-checkout="urlDoCheckout"
            :href-whatsapp="hrefWhatsapp"
            :atualizando="atualizando"
            @iniciar="iniciarPagamento"
          />
        </div>
      </div>
      <BarraDoCarrinhoCelular
        v-if="totais"
        :totais="totais"
        :url-do-checkout="urlDoCheckout"
        @finalizar="resumo?.finalizar()"
        @iniciar="iniciarPagamento"
      />
    </template>
  </div>
</template>
