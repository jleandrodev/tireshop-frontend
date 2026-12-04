<script setup lang="ts">
import { computed } from 'vue'
import '~/assets/css/home.css'
import { rotas } from '~~/layers/shared'
import { usePaginaInicial } from '~~/layers/conteudo'
import { useBuscaPneu } from '~~/layers/catalogo'

// T-1436 · REQ-14-06 (REQ-13-10): a página de não encontrado — "404" grande e decorativo no
// centro, o H1, o botão para a Home, o filtro de pneus e o "Guia do Pneu". Componente próprio
// porque só a 404 faz essas buscas: a página de erro (500) continua mínima, sem depender da API.
// O blog vem de `GET /home`; se falhar, a seção some. A busca navega com `navigateTo`, e o
// roteador do Nuxt limpa o erro ao trocar de rota.
const {
  opcoes,
  estado: estadoDaBusca,
  veiculos,
  estadoDeVeiculos,
  buscar,
  tentarDeNovo,
  carregarVeiculos,
} = useBuscaPneu()

const { pagina } = usePaginaInicial()
const artigos = computed(() => pagina.value?.blog ?? [])
const hrefDoBlog = computed(() => {
  const primeiro = artigos.value[0]
  return primeiro ? new URL('.', primeiro.href).toString() : null
})
</script>

<template>
  <div class="ts-404">
    <div class="ts-container ts-404__topo">
      <p class="ts-404__codigo" aria-hidden="true">404</p>
      <h1>Página não encontrada</h1>
      <p>O endereço que você tentou abrir não existe mais ou nunca existiu.</p>
      <Botao :href="rotas.home()" variante="acao">Voltar para a Home</Botao>
    </div>
    <div class="ts-container ts-404__filtro">
      <FiltroPneus
        :opcoes="opcoes"
        :estado="estadoDaBusca"
        :veiculos="veiculos"
        :estado-de-veiculos="estadoDeVeiculos"
        @buscar="buscar"
        @tentar-de-novo="tentarDeNovo"
        @carregar-veiculos="carregarVeiculos"
      />
    </div>
    <BlogDaHome :artigos="artigos" :href-todos="hrefDoBlog" />
  </div>
</template>
