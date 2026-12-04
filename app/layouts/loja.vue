<script setup lang="ts">
import '~/assets/css/institucional.css'
import { useLojaDaRota } from '~~/layers/lojas'

// T-1226 · REQ-12-08, REQ-12-09, REQ-12-20 (ADR 0009): o layout da página de loja física,
// independente do e-commerce — cabeçalho, conteúdo, rodapé e botão flutuante **da loja**. Sem
// cabeçalho, menu, busca, minicart, rodapé e faixa de avaliações do site. O aviso de cookies entra
// sem o verde de ação, que não existe na loja (T-1707). Lê a mesma loja que a
// página (`useLojaDaRota`, um pedido só). Sem loja (falha da API), só o conteúdo: a página mostra
// o estado de erro, sem contatos de ninguém. Não importa Carrinho, Entrega nem Conteúdo.
const { loja } = useLojaDaRota()
</script>

<template>
  <a href="#conteudo" class="ts-skip">Pular para o conteúdo</a>
  <LojaCabecalho v-if="loja" :loja="loja" />
  <main id="conteudo" tabindex="-1">
    <slot />
  </main>
  <LojaRodape v-if="loja" :loja="loja" />
  <LojaBotaoWhatsapp v-if="loja" :loja="loja" />
  <AvisoCookies sem-acao />
</template>
