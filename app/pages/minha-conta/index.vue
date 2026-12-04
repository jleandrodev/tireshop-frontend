<script setup lang="ts">
import { computed } from 'vue'
import '~/assets/css/formularios.css'
import '~/assets/css/conta.css'
import { linkDoWhatsapp, rotas } from '~~/layers/shared'
import { useConta, type ErroDaConta, type PedidoResumo } from '~~/layers/conta'
import { useNavegacao } from '~~/layers/conteudo'

// T-1439, T-1440 · REQ-14-09, REQ-14-10 (P11): o ponto de partida da conta — o último pedido e os
// atalhos. Os dados são lidos a cada requisição (página sem cache compartilhado).
definePageMeta({ middleware: 'conta' })
useCabecaPrivada('Minha conta', rotas.minhaConta())

const { navegacao } = useNavegacao()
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
const ultimo = computed(() => busca.data.value?.pedidos[0] ?? null)
const erro = computed(() => busca.data.value?.erro ?? null)
useSessaoExpirada(() => erro.value)
const router = useRouter()
</script>

<template>
  <div class="ts-container ts-pagina">
    <Migalhas :migalhas="[{ rotulo: 'Minha conta', href: null }]" />
    <CascaDaConta titulo="Visão geral" @saiu="router.push(rotas.entrar())">
      <section class="ts-conta__bloco" aria-labelledby="t-ultimo">
        <h2 id="t-ultimo">Último pedido</h2>
        <Esqueleto v-if="busca.status.value === 'pending'" largura="100%" :altura="220" />
        <EstadoDeErro v-else-if="erro" :erro="erro" @tentar="busca.refresh()" />
        <CartaoDePedido v-else-if="ultimo" :pedido="ultimo" nivel-titulo="h3" />
        <EstadoVazio
          v-else
          titulo="Você ainda não fez pedidos"
          texto="Quando comprar, o pedido, o rastreio e os documentos aparecem aqui."
        >
          <NuxtLink class="ts-btn ts-btn--acao" :to="rotas.home()">Buscar pneus</NuxtLink>
        </EstadoVazio>
      </section>
      <section class="ts-conta__bloco" aria-labelledby="t-atalhos">
        <h2 id="t-atalhos">Atalhos</h2>
        <ul class="ts-atalhos">
          <li>
            <NuxtLink :to="rotas.meusPedidos()">
              <Icone nome="package" /><strong>Meus pedidos</strong
              ><span>Rastreio e documentos</span>
            </NuxtLink>
          </li>
          <li>
            <NuxtLink :to="rotas.meusDados()">
              <Icone nome="user" /><strong>Meus dados</strong><span>Perfil e senha</span>
            </NuxtLink>
          </li>
          <li>
            <NuxtLink :to="rotas.meusEnderecos()">
              <Icone nome="map-pin" /><strong>Endereços</strong><span>Onde receber</span>
            </NuxtLink>
          </li>
          <li v-if="navegacao">
            <a :href="linkDoWhatsapp(navegacao.contato.whatsapp)">
              <Icone nome="whatsapp" /><strong>WhatsApp</strong><span>Fale com a TireShop</span>
            </a>
          </li>
        </ul>
      </section>
    </CascaDaConta>
  </div>
</template>
