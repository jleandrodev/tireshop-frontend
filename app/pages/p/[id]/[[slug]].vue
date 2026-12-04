<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import '~/assets/css/catalogo.css'
import { comercio, rotas, useMedicao, useMetadados, useOrigemDoSite } from '~~/layers/shared'
import {
  itemDoProduto,
  metadadosDoProduto,
  seloFrete,
  useBuscaPneu,
  useProduto,
  useRelacionados,
} from '~~/layers/catalogo'
import { QUANTIDADE_MAXIMA, QUANTIDADE_MINIMA, useCarrinho } from '~~/layers/carrinho'
import { useNavegacao } from '~~/layers/conteudo'

// T-0425..T-0430 · REQ-04-01..REQ-04-24: a página de produto. Fina: busca o produto no servidor
// (`useProduto`, 404 quando não existe) e compõe os blocos dos contextos — Catálogo (galeria,
// cartão de compra, miolo, relacionados), Entrega (`SimuladorFrete`, no encaixe `frete` do
// cartão), Relacionamento (`FormularioAviseMe`, no encaixe `aviso`), Carrinho (`comprar` e os
// limites de 1 a 8) e Conteúdo (o WhatsApp da navegação). Aceita `/p/{id}` com ou sem slug; a
// canônica usa o slug oficial (D2). Avaliações (módulo 07, T-0711) entram no encaixe da seção
// `AvaliacoesProduto`, buscadas só no navegador. A faixa global de avaliações não aparece aqui: o lugar dela
// no layout (`faixa`) só é preenchido por quem a quer.
const route = useRoute()
const id = String(route.params.id ?? '')

const produto = await useProduto(id)

const { opcoes, estado: estadoDaBusca, buscar } = useBuscaPneu()
const { navegacao } = useNavegacao()
const whatsapp = computed(() => navegacao.value?.contato.whatsapp ?? null)

// T-0428 · REQ-04-08, REQ-04-18: a quantidade é uma só para o cartão e para a barra fixa.
const quantidade = ref(QUANTIDADE_MINIMA)
const { comprar } = useCarrinho()

// T-1709 · REQ-17-03
const medidor = useMedicao()
onMounted(() =>
  medidor.registrar({
    nome: 'view_item',
    ecommerce: comercio([itemDoProduto(produto.resumo(), 1)]),
  }),
)

function comprarEste(): void {
  void comprar(produto.resumo(), quantidade.value)
}

// T-0427 · REQ-04-17: os relacionados chegam depois, no navegador; vazio ou falha somem com a
// seção (e com o link para ela no cartão sem estoque).
const { produtos: relacionados, estado: estadoDosRelacionados } = useRelacionados(produto.id)
const mostraRelacionados = computed(
  () => estadoDosRelacionados.value === 'carregando' || estadoDosRelacionados.value === 'sucesso',
)

function comprarRelacionado(idDoRelacionado: string): void {
  const escolhido = relacionados.value.find((item) => item.id === idDoRelacionado)
  if (escolhido) void comprar(escolhido)
}

// T-0428: com a barra fixa no celular, o layout sobe o WhatsApp e o aviso de cookies
// (`body.ts-tem-barra`, catalogo.css).
const temBarra = produto.podeComprar() && produto.mostraPreco()

// T-0430 · REQ-04-23: metadados e JSON-LD no HTML do servidor.
// T-1302: aplicados por `useMetadados` (robots do ambiente); origem de `NUXT_PUBLIC_SITE_URL`.
const metadados = metadadosDoProduto(produto, useOrigemDoSite())
useMetadados(() => metadados)
useHead({ bodyAttrs: temBarra ? { class: 'ts-tem-barra' } : {} })

const textoFreteGratis = seloFrete(produto.resumo())
// Pendência do módulo: a página "como funciona" da oficina conveniada ainda é a do site atual.
const HREF_COMO_FUNCIONA = 'https://www.tireshop.com.br/EntregaLojaFisica'
</script>

<template>
  <div>
    <FiltroPneusCompacto :opcoes="opcoes" :estado="estadoDaBusca" @buscar="buscar" />
    <div class="ts-container ts-pagina ts-produto">
      <Migalhas :migalhas="produto.migalhas" />
      <div class="ts-produto__grade">
        <GaleriaProduto :produto="produto" />
        <BlocoCompra
          :quantidade="quantidade"
          :produto="produto"
          :whatsapp="whatsapp"
          :minimo="QUANTIDADE_MINIMA"
          :maximo="QUANTIDADE_MAXIMA"
          :alternativas="mostraRelacionados"
          @update:quantidade="quantidade = $event"
          @comprar="comprarEste"
        >
          <template #frete>
            <SimuladorFrete
              :itens="[{ produtoId: produto.id, quantidade }]"
              :texto-frete-gratis="textoFreteGratis"
              :href-como-funciona="HREF_COMO_FUNCIONA"
              :href-prazo-de-entrega="rotas.politica('prazo-de-entrega')"
            />
          </template>
          <template #aviso>
            <FormularioAviseMe :produto-id="produto.id" />
          </template>
        </BlocoCompra>
      </div>
      <FaixaConfianca :garantia="produto.garantia" />
      <AncorasProduto :produto="produto" />
      <DescricaoProduto :descricao="produto.descricao" />
      <FichaTecnica :ficha="produto.ficha" />
      <EtiquetaInmetro :inmetro="produto.inmetro" />
      <VeiculosCompativeis :produto="produto" />
      <AvaliacoesProduto
        v-if="produto.temAvaliacao() && produto.nota !== undefined"
        :nota="produto.nota"
        :total="produto.totalAvaliacoes ?? 0"
      >
        <SecaoAvaliacoesProduto :produto-id="produto.id" />
      </AvaliacoesProduto>
      <PerguntasProduto v-if="produto.perguntas.length > 0" :perguntas="produto.perguntas" />
    </div>
    <VejaTambem
      v-if="mostraRelacionados"
      :titulo="produto.podeComprar() ? 'Veja também' : 'Alternativas disponíveis'"
      :aro="produto.medida.aro"
      :departamento="produto.departamento"
      :produtos="relacionados"
      :carregando="estadoDosRelacionados === 'carregando'"
      @comprar="comprarRelacionado"
    />
    <BarraCompraCelular v-if="temBarra" :produto="produto" @comprar="comprarEste" />
  </div>
</template>
