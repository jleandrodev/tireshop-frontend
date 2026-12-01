<script setup lang="ts">
import { computed } from 'vue'
import '~/assets/css/institucional.css'
import { metadadosDoHub, migalhasDoHub, useLojasDoSite } from '~~/layers/lojas'
import { useResumoDaLoja } from '~~/layers/avaliacoes'

// T-1214 · REQ-12-01..REQ-12-07: o hub `/lojas`, no layout do e-commerce. Compõe Lojas (cartões,
// "Três jeitos de comprar", "Onde estamos", texto de apoio ou FAQ, metadados) e Avaliações (a faixa
// antes do rodapé). Sem filtro de pneus (nem o compacto). As lojas vêm de `GET /lojas` no servidor,
// pela mesma busca do mega menu do layout (`useLojasDoSite`, chave `lojas`: um pedido só). Falha
// vira o estado de erro com "Tentar de novo", e a página responde 200.
const TITULO_PADRAO = 'Lojas físicas TireShop: pneus e serviços automotivos'

const avaliacoes = useResumoDaLoja()
const { hub, lojas, erro, carregando, recarregar, pronto } = useLojasDoSite()
await pronto

const fechamento = computed(() => hub.value?.fechamento() ?? 'nada')
const perguntas = computed(() =>
  (hub.value?.faq ?? []).map((item, indice) => ({
    id: `p${indice + 1}`,
    pergunta: item.pergunta,
    resposta: item.resposta,
  })),
)
// O `Migalhas` do kernel já começa pela Home.
const migalhas = migalhasDoHub().slice(1)

const origem = useRequestURL().origin
const metadados = computed(() => (hub.value ? metadadosDoHub(hub.value, origem) : null))

useSeoMeta({
  title: () => metadados.value?.titulo ?? 'Lojas físicas | TireShop',
  description: () => metadados.value?.descricao,
  robots: () => metadados.value?.robots ?? 'noindex, follow',
})
useHead({
  link: () => (metadados.value ? [{ rel: 'canonical', href: metadados.value.canonica }] : []),
  script: () =>
    (metadados.value?.jsonLd ?? []).map((bloco) => ({
      type: 'application/ld+json',
      innerHTML: JSON.stringify(bloco),
    })),
})
</script>

<template>
  <div>
    <div class="ts-container ts-pagina ts-pagina--lojas">
      <Migalhas :migalhas="migalhas" />
      <header class="ts-hub__cabeca">
        <p class="ts-politica__eyebrow">Lojas físicas</p>
        <h1>{{ hub?.titulo ?? TITULO_PADRAO }}</h1>
        <p v-if="hub" class="ts-hub__intro">{{ hub.intro }}</p>
      </header>
      <ol v-if="carregando" class="ts-hub__lojas" aria-hidden="true">
        <li v-for="n in 5" :key="n"><Esqueleto largura="100%" :altura="220" /></li>
      </ol>
      <ol v-else-if="lojas.length > 0" class="ts-hub__lojas" aria-label="Lojas físicas">
        <li v-for="loja in lojas" :key="loja.slug">
          <CartaoLojaHub :loja="loja" />
        </li>
      </ol>
      <div v-else-if="erro" class="ts-hub__lojas ts-hub__erro">
        <EstadoDeErro :erro="erro" @tentar="recarregar()" />
      </div>
      <div v-else-if="hub" class="ts-hub__lojas">
        <EstadoVazio
          titulo="Nenhuma loja para mostrar agora"
          texto="Fale com a TireShop pelo WhatsApp do site ou volte daqui a pouco."
        />
      </div>
    </div>
    <template v-if="hub && lojas.length > 0">
      <HubTresJeitos
        :cidades-com-agendamento="hub.cidadesComAgendamento()"
        :total-de-lojas="lojas.length"
      />
      <HubOndeEstamos :lojas="lojas" />
    </template>
    <section
      v-if="hub?.textoApoio && fechamento === 'texto'"
      id="sobre-as-lojas"
      class="ts-secao ts-secao--cinza"
      aria-label="Sobre as lojas físicas TireShop"
    >
      <div class="ts-container">
        <TextoDeApoio
          :titulo="hub.textoApoio.titulo"
          nivel-titulo="h2"
          :corpo="hub.textoApoio.html"
        />
      </div>
    </section>
    <section
      v-else-if="fechamento === 'faq'"
      id="faq"
      class="ts-secao ts-secao--cinza"
      aria-labelledby="t-faq"
    >
      <div class="ts-container ts-faq-grade">
        <div class="ts-faq-grade__lado">
          <h2 id="t-faq" class="ts-secao__titulo">Perguntas sobre as lojas</h2>
          <p>Não achou a resposta? Fale com a loja mais próxima pelo WhatsApp.</p>
        </div>
        <Acordeao :itens="perguntas" prefixo-id="faq" />
      </div>
    </section>
    <FaixaAvaliacoes
      v-if="avaliacoes.estado.value === 'sucesso' && avaliacoes.resumo.value"
      :resumo="avaliacoes.resumo.value"
    />
  </div>
</template>
