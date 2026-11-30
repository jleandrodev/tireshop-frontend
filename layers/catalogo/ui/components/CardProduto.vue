<script setup lang="ts">
import { rotas } from '#layers/shared'
import {
  podeComprar,
  seloFrete,
  textoDaAvaliacao,
  type ProdutoResumo,
} from '../../domain/produto-resumo'

// T-0313 · REQ-03-03, REQ-03-04: mostra o produto como no protótipo (classes `ts-card*`,
// `ts-preco*`, `ts-selo*`, `ts-estrelas` — nenhuma classe nova). Nunca recalcula preço (RNF-07):
// só formata o que a API já mandou pronto.
const props = defineProps<{
  produto: ProdutoResumo
}>()

const emit = defineEmits<{ comprar: [id: string] }>()

const CAMINHO_SELO_FRETE: Record<string, string> = {
  'Sul e Sudeste': '/img/selos/frete-sul-sudeste.gif',
  'todo o Brasil': '/img/selos/frete-brasil.gif',
}

function caminhoSeloFrete(): string {
  const regiao = props.produto.frete?.regiao
  return (regiao && CAMINHO_SELO_FRETE[regiao]) || '/img/selos/frete-brasil.gif'
}
</script>

<template>
  <article class="ts-card">
    <div class="ts-card__midia">
      <div v-if="produto.promocao" class="ts-selos ts-card__selos">
        <span class="ts-selo ts-selo--promo">Promoção</span>
      </div>
      <span v-if="produto.tem360" class="ts-selo ts-selo--360 ts-card__360">360°</span>
      <img
        class="ts-card__foto"
        :src="produto.imagem.src"
        :width="produto.imagem.largura"
        :height="produto.imagem.altura"
        :alt="produto.imagem.alt"
        loading="lazy"
      />
    </div>
    <div class="ts-card__corpo">
      <h2 class="ts-card__nome">
        <a :href="rotas.produto(produto)">{{ produto.nome }}</a>
      </h2>
      <div v-if="produto.nota !== undefined" class="ts-card__avaliacao">
        <span class="ts-estrelas" :aria-label="textoDaAvaliacao(produto)">
          <Icone
            v-for="estrela in 5"
            :key="estrela"
            :nome="estrela <= Math.round(produto.nota) ? 'star-cheia' : 'star'"
            :class="{ 'ts-estrela--vazia': estrela > Math.round(produto.nota) }"
          />
        </span>
      </div>
      <div v-if="podeComprar(produto) && produto.preco" class="ts-preco">
        <span v-if="produto.preco.de" class="ts-preco__de">
          {{ produto.preco.de.formatar() }}
          <span class="ts-sr-only">Preço anterior</span>
        </span>
        <div class="ts-preco__prazo">
          <strong class="ts-preco__valor">{{ produto.preco.parcelado.total.formatar() }}</strong>
          <span class="ts-preco__rotulo"
            >em até <strong>{{ produto.preco.parcelado.parcelas }}x</strong> de
            {{ produto.preco.parcelado.valorParcela.formatar() }} sem juros</span
          >
        </div>
        <p class="ts-preco__vista">
          <strong>{{ produto.preco.aVista.valor.formatar() }}</strong> à vista
        </p>
      </div>
      <div v-if="produto.frete" class="ts-card__frete">
        <img
          class="ts-selo-frete"
          :src="caminhoSeloFrete()"
          width="196"
          height="44"
          :alt="seloFrete(produto)"
        />
      </div>
      <div class="ts-card__acao">
        <Botao
          v-if="podeComprar(produto)"
          type="button"
          variante="acao"
          :aria-label="`Comprar ${produto.nome}`"
          @click="emit('comprar', produto.id)"
        >
          Comprar
        </Botao>
        <Botao v-else :href="rotas.produto(produto)">Avise-me</Botao>
      </div>
    </div>
  </article>
</template>
