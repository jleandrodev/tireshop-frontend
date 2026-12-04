<script setup lang="ts">
import { rotas, useMetadados } from '~~/layers/shared'

// T-0213 · REQ-02-17 (ADR 0010): esta página substitui `app.vue` inteiro quando o Nuxt mostra um
// erro fatal — por isso o `<NuxtLayout>` aqui dentro (cabeçalho e rodapé não vêm de outro lugar) e
// o `<SpriteDeIcones />` (T-1436: sem ele, os ícones do cabeçalho, do rodapé e do WhatsApp saíam
// vazios). `statusCode` vem de `createError({ statusCode })`, lançado pelas páginas dos contextos
// quando o caso de uso devolve `NaoEncontrado` (404) ou por qualquer erro inesperado (os demais).
//
// T-1301 · REQ-13-10: vale para todo tipo de rota — inclusive `/lojas/<slug>` sem loja, que usa o
// layout do site (não há loja para montar o layout `loja`). Nada do erro chega à tela: nem
// mensagem, nem pilha, nem o caminho do campo de um `ErroDeContrato` — só o texto fixo.
// Sem metadados: `noindex` e nenhuma canônica (`useMetadados`). Se a navegação também falhou, o
// layout já cai na versão mínima (logo e esta página, sem menu nem rodapé). "Tentar de novo"
// limpa o erro e pede a mesma rota de novo, na variante de contorno (ADR 0006: o verde é só de
// seguir, comprar e confirmar).
const props = defineProps<{ error: { statusCode: number } }>()

const ehNaoEncontrado = props.error.statusCode === 404
const titulo = ehNaoEncontrado ? 'Página não encontrada' : 'Algo deu errado'

useMetadados(() => null, { tituloPadrao: `${titulo} | TireShop` })

const route = useRoute()
function tentarDeNovo(): void {
  void clearError({ redirect: route.fullPath })
}
</script>

<template>
  <SpriteDeIcones />
  <NuxtLayout name="default">
    <PaginaNaoEncontrada v-if="ehNaoEncontrado" />
    <div v-else class="ts-container ts-erro">
      <h1>{{ titulo }}</h1>
      <p>Algo deu errado do nosso lado. Tente de novo em alguns minutos.</p>
      <div class="ts-erro__acoes">
        <Botao @click="tentarDeNovo">Tentar de novo</Botao>
        <Botao :href="rotas.home()" variante="acao">Voltar para a Home</Botao>
      </div>
    </div>
  </NuxtLayout>
</template>
