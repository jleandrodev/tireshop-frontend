<script setup lang="ts">
import type { Carrinho } from '../../domain/carrinho'
import type { EstadoDoCarrinho } from '../stores/carrinho'

// T-0609 · REQ-06-04, REQ-06-09, REQ-06-10: o painel lateral do carrinho. É só apresentação: o
// estado chega por props e as intenções saem por eventos — quem liga ao `useCarrinho` é o layout
// padrão (T-0611). O diálogo, o foco preso, Esc, clique fora e a devolução do foco são do
// `Dialogo` do kernel (T-0112).
// T-0610 · REQ-06-11, REQ-06-13: os quatro estados do bloco (padrão P7) — carregando (esqueleto),
// vazio, erro ao carregar ("Tentar de novo") e erro numa alteração (itens continuam, mensagem em
// `role="alert"`). Com `atualizando`, os totais ficam esmaecidos e `aria-busy`.
const props = defineProps<{
  aberto: boolean
  carrinho: Carrinho
  estado: EstadoDoCarrinho
  aviso?: string
  erro?: string
  atualizando?: boolean
}>()

const emit = defineEmits<{
  fechar: []
  alterar: [produtoId: string, quantidade: number]
  remover: [produtoId: string]
  'buscar-pela-medida': []
  tentar: []
}>()

const urlDoCarrinho = String(useRuntimeConfig().public.urlDoCarrinho ?? '#')

const carregando = computed(() => props.estado === 'carregando' || props.estado === 'ocioso')
const erroAoCarregar = computed(() => props.estado === 'erro')
const vazio = computed(
  () => !carregando.value && !erroAoCarregar.value && props.carrinho.estaVazio(),
)
const comItens = computed(() => !carregando.value && !erroAoCarregar.value && !vazio.value)
const totais = computed(() => props.carrinho.totais())

// Spec 06, seção 6: depois de remover, o foco vai para o botão de fechar (a linha some).
async function aoRemover(produtoId: string): Promise<void> {
  emit('remover', produtoId)
  await nextTick()
  document.querySelector<HTMLElement>('.ts-minicart .ts-dialogo__fechar')?.focus()
}
</script>

<template>
  <Dialogo
    :aberto="aberto"
    titulo="Seu carrinho"
    rotulo-fechar="Fechar o carrinho"
    variante="direita"
    class="ts-minicart"
    @fechar="emit('fechar')"
  >
    <p class="ts-minicart__aviso" role="status">{{ aviso }}</p>
    <p v-if="erro && !erroAoCarregar" class="ts-minicart__erro" role="alert">{{ erro }}</p>

    <div v-if="carregando" class="ts-minicart__itens" data-estado="carregando">
      <Esqueleto largura="100%" :altura="88" />
      <Esqueleto largura="100%" :altura="88" />
    </div>

    <div v-else-if="erroAoCarregar" class="ts-minicart__vazio" role="alert">
      <p><strong>Não foi possível carregar o carrinho.</strong></p>
      <button type="button" class="ts-btn ts-btn--outline" @click="emit('tentar')">
        Tentar de novo
      </button>
    </div>

    <div v-else-if="vazio" class="ts-minicart__vazio">
      <p><strong>Seu carrinho está vazio.</strong></p>
      <p>Escolha a largura, a altura e o aro e veja os pneus que servem no seu carro.</p>
      <button type="button" class="ts-btn ts-btn--acao" @click="emit('buscar-pela-medida')">
        Buscar pela medida
      </button>
    </div>

    <template v-if="comItens">
      <ul class="ts-minicart__itens">
        <ItemDoMinicart
          v-for="item in carrinho.itens()"
          :key="item.produto.id"
          :item="item"
          @alterar="emit('alterar', item.produto.id, $event)"
          @remover="aoRemover(item.produto.id)"
        />
      </ul>
      <div class="ts-minicart__rodape">
        <div
          class="ts-minicart__totais"
          :class="{ 'ts-minicart__totais--desatualizados': atualizando }"
          :aria-busy="atualizando ? 'true' : undefined"
          data-totais
        >
          <template v-if="totais">
            <div class="ts-minicart__total">
              <span>Total à vista</span>
              <strong class="ts-num">{{ totais.aVista.formatar() }}</strong>
            </div>
            <p class="ts-minicart__parcela">
              no Pix ou boleto. Ou <strong>{{ totais.parcelado.total.formatar() }}</strong> em até
              {{ totais.parcelado.parcelas }}x sem juros.
            </p>
          </template>
        </div>
        <p class="ts-minicart__frete">
          O frete e o prazo de entrega são calculados pelo CEP, no carrinho.
        </p>
        <NuxtLink
          class="ts-btn ts-btn--acao ts-btn--block"
          :to="urlDoCarrinho"
          @click="emit('fechar')"
        >
          Ir para o carrinho
        </NuxtLink>
        <button type="button" class="ts-btn ts-btn--outline ts-btn--block" @click="emit('fechar')">
          Continuar comprando
        </button>
      </div>
    </template>
  </Dialogo>
</template>
