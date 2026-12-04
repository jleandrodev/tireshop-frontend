<script setup lang="ts">
import { ref } from 'vue'
import { classificarHref, rotas } from '#layers/shared'
import { tipoDoItemDeMenu, type LojaDoMenu } from '../../domain/navegacao'
import { fornecerCoordenadorMegaMenu } from '../composables/use-coordenador-mega-menu'
import { useNavegacao } from '../composables/use-navegacao'

// T-0205..T-0209 · REQ-02-02..REQ-02-09: barra de topo, logo, busca por medida, "Entrar",
// carrinho, os mega menus do computador e a gaveta do celular. O cabeçalho não importa Catálogo,
// Carrinho, Lojas nem Conta — a contagem, a lista de lojas e o nome de quem está na conta chegam
// por prop (REQ-02-01, A5).
// T-1439 · REQ-14-09: "Entrar" leva a `/entrar`; com alguém na conta, vira "Olá, <nome>".
defineProps<{
  quantidadeNoCarrinho: number
  lojas: readonly LojaDoMenu[]
  mensagemDeErroDaBusca?: string
  primeiroNomeDoCliente?: string
}>()
const emit = defineEmits<{
  buscar: [texto: string]
  'abrir-carrinho': []
  'abrir-menu': []
  sair: []
}>()

const { navegacao } = useNavegacao()
fornecerCoordenadorMegaMenu()
const gavetaAberta = ref(false)

function abrirGaveta(): void {
  gavetaAberta.value = true
  emit('abrir-menu')
}

function rotuloDoCarrinho(quantidade: number): string {
  if (quantidade === 0) return 'Carrinho, vazio'
  return `Carrinho, ${quantidade} pneu${quantidade === 1 ? '' : 's'}`
}
</script>

<template>
  <!-- T-1434: a barra de topo fica fora do `header` fixo, como no protótipo: ela rola com a
       página e o cabeçalho fixo tem a altura que a lateral e as âncoras descontam. -->
  <BarraDeTopo
    v-if="navegacao"
    :telefone="navegacao.contato.telefone"
    :whatsapp="navegacao.contato.whatsapp"
  />
  <header class="ts-header">
    <div class="ts-container ts-header__row">
      <button
        type="button"
        class="ts-header__menu-btn"
        aria-label="Abrir menu"
        @click="abrirGaveta"
      >
        <Icone nome="menu" />
      </button>
      <NuxtLink :to="rotas.home()" class="ts-header__logo" aria-label="TireShop, página inicial">
        <img src="/img/logo-tireshop.svg" alt="" width="147" height="40" />
      </NuxtLink>
      <BuscaPorMedida :mensagem-de-erro="mensagemDeErroDaBusca" @buscar="emit('buscar', $event)" />
      <div class="ts-header__acoes">
        <NuxtLink
          v-if="primeiroNomeDoCliente"
          :to="rotas.minhaConta()"
          class="ts-header__acao ts-header__conta ts-header__conta--logada"
          :aria-label="`Olá, ${primeiroNomeDoCliente}: minha conta`"
        >
          <Icone nome="user" />
          <span>Olá, {{ primeiroNomeDoCliente }}</span>
        </NuxtLink>
        <NuxtLink
          v-else
          :to="rotas.entrar()"
          class="ts-header__acao ts-header__conta"
          aria-label="Entrar"
        >
          <Icone nome="user" />
          <span>Entrar</span>
        </NuxtLink>
        <button
          type="button"
          class="ts-header__acao ts-header__carrinho"
          :aria-label="rotuloDoCarrinho(quantidadeNoCarrinho)"
          aria-haspopup="dialog"
          @click="emit('abrir-carrinho')"
        >
          <Icone nome="shopping-cart" />
          <span>Carrinho</span>
          <!-- O espaço separa "Carrinho" do número no texto visível (WCAG 2.5.3). -->
          {{ ' ' }}
          <span v-if="quantidadeNoCarrinho > 0" class="ts-header__qtd ts-num" aria-hidden="true">{{
            quantidadeNoCarrinho
          }}</span>
        </button>
      </div>
    </div>
    <nav v-if="navegacao" class="ts-nav" aria-label="Principal">
      <ul class="ts-container ts-nav__lista">
        <li class="ts-nav__deps">
          <MegaMenu rotulo="Departamentos">
            <template #default="{ fechar }">
              <MegaMenuDepartamentos
                :departamentos="navegacao.departamentos"
                :ajuda="navegacao.ajuda"
                :extras="navegacao.extras"
                @fechar="fechar"
              />
            </template>
          </MegaMenu>
        </li>
        <template v-for="item in navegacao.menu" :key="item.rotulo">
          <li v-if="tipoDoItemDeMenu(item) === 'lojas'">
            <MegaMenuLojas
              :lojas="lojas"
              :telefone="navegacao.contato.telefone"
              :whatsapp="navegacao.contato.whatsapp"
            />
          </li>
          <li v-else-if="tipoDoItemDeMenu(item) === 'marcas'">
            <MegaMenuMarcas :marcas="navegacao.marcas" />
          </li>
          <li v-else>
            <!-- T-1434: atalho para uma seção (`/#ofertas`) não é a página atual na Home. -->
            <NuxtLink
              v-if="classificarHref(item.href) === 'interno'"
              :to="item.href!"
              :aria-current-value="item.href!.includes('#') ? 'false' : 'page'"
            >
              {{ item.rotulo }}
            </NuxtLink>
            <a v-else-if="item.href" :href="item.href" target="_blank" rel="noopener noreferrer">
              {{ item.rotulo }}
            </a>
          </li>
        </template>
      </ul>
    </nav>
    <MenuCelular
      v-if="navegacao"
      :aberto="gavetaAberta"
      :departamentos="navegacao.departamentos"
      :menu="navegacao.menu"
      :marcas="navegacao.marcas"
      :ajuda="navegacao.ajuda"
      :extras="navegacao.extras"
      :telefone="navegacao.contato.telefone"
      :whatsapp="navegacao.contato.whatsapp"
      :atendimento="navegacao.contato.atendimento"
      :primeiro-nome-do-cliente="primeiroNomeDoCliente"
      @sair="emit('sair')"
      @fechar="gavetaAberta = false"
    />
  </header>
</template>
