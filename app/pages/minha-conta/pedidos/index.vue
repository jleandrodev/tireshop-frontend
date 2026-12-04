<script setup lang="ts">
import { computed } from 'vue'
import '~/assets/css/formularios.css'
import '~/assets/css/conta.css'
import { rotas } from '~~/layers/shared'
import {
  filtrarPedidos,
  filtroDaConsulta,
  useConta,
  type ErroDaConta,
  type PedidoResumo,
} from '~~/layers/conta'

// T-1440 · REQ-14-10 (P12): os pedidos, com o filtro por situação na URL (`?situacao=`).
definePageMeta({ middleware: 'conta' })
useCabecaPrivada('Meus pedidos', rotas.meusPedidos())

const route = useRoute()
const router = useRouter()
const { listarPedidos } = useConta()

const busca = useAsyncData<{ pedidos: readonly PedidoResumo[]; erro: ErroDaConta | null }>(
  'conta:pedidos',
  async () => {
    const resultado = await listarPedidos()
    return resultado.ok
      ? { pedidos: resultado.valor, erro: null }
      : { pedidos: [], erro: resultado.erro }
  },
)
await busca
const erro = computed(() => busca.data.value?.erro ?? null)
useSessaoExpirada(() => erro.value)

const FILTROS = [
  { id: 'todos', rotulo: 'Todos' },
  { id: 'andamento', rotulo: 'Em andamento' },
  { id: 'entregues', rotulo: 'Entregues' },
] as const

const filtro = computed(() => filtroDaConsulta(route.query.situacao))
const todos = computed(() => busca.data.value?.pedidos ?? [])
const mostrados = computed(() => filtrarPedidos(todos.value, filtro.value))

function para(id: string) {
  return { path: rotas.meusPedidos(), query: id === 'todos' ? {} : { situacao: id } }
}
</script>

<template>
  <div class="ts-container ts-pagina">
    <Migalhas
      :migalhas="[
        { rotulo: 'Minha conta', href: rotas.minhaConta() },
        { rotulo: 'Meus pedidos', href: null },
      ]"
    />
    <CascaDaConta
      titulo="Meus pedidos"
      descricao="Acompanhe a entrega e baixe os documentos de cada compra."
      @saiu="router.push(rotas.entrar())"
    >
      <Esqueleto v-if="busca.status.value === 'pending'" largura="100%" :altura="320" />
      <EstadoDeErro v-else-if="erro" :erro="erro" @tentar="busca.refresh()" />
      <EstadoVazio
        v-else-if="todos.length === 0"
        titulo="Você ainda não fez pedidos"
        texto="Quando comprar, o pedido, o rastreio e os documentos aparecem aqui."
      >
        <NuxtLink class="ts-btn ts-btn--acao" :to="rotas.home()">Buscar pneus</NuxtLink>
      </EstadoVazio>
      <template v-else>
        <nav class="ts-filtro-pedidos" aria-label="Filtrar pedidos">
          <NuxtLink
            v-for="opcao in FILTROS"
            :key="opcao.id"
            :to="para(opcao.id)"
            :aria-current="filtro === opcao.id ? 'true' : undefined"
            aria-current-value="false"
          >
            {{ opcao.rotulo }}
          </NuxtLink>
        </nav>
        <p class="ts-sr-only" role="status">{{ mostrados.length }} pedidos na lista</p>
        <EstadoVazio
          v-if="mostrados.length === 0"
          titulo="Nenhum pedido nesta situação"
          texto="Escolha outro filtro para ver os demais."
        />
        <ol v-else class="ts-pedidos">
          <li v-for="pedido in mostrados" :key="pedido.numero">
            <CartaoDePedido :pedido="pedido" />
          </li>
        </ol>
      </template>
    </CascaDaConta>
  </div>
</template>
