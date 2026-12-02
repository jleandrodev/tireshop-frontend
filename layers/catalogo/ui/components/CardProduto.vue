<script setup lang="ts">
import { rotas } from '#layers/shared'
import {
  podeComprar,
  seloFrete,
  textoDaAvaliacao,
  type ProdutoResumo,
} from '../../domain/produto-resumo'
import { caminhoDoSeloFrete } from '../selo-frete'

// T-0313 · REQ-03-03, REQ-03-04: mostra o produto como no protótipo (classes `ts-card*`,
// `ts-preco*`, `ts-selo*`, `ts-estrelas` — nenhuma classe nova). Nunca recalcula preço (RNF-07):
// só formata o que a API já mandou pronto.
// T-1221 · REQ-12-14 (spec 12): a variante `loja` é a vitrine da página de loja física — o preço
// da loja como veio da API (`parcelas`, `valorParcela`, `aVista` e o `descontoPercentual` "em
// compras na loja"), o botão "Pedir no WhatsApp" para o link recebido (o WhatsApp da loja), sem
// selo de frete, sem Comprar e sem link no nome (um link levaria ao e-commerce, ADR 0009). Sem a
// prop, o card do e-commerce não muda.
const props = withDefaults(
  defineProps<{
    produto: ProdutoResumo
    variante?: 'site' | 'loja'
    linkWhatsapp?: string
    /** T-1308: card da primeira fileira da listagem (candidato a LCP): sem `lazy`. */
    prioritario?: boolean
  }>(),
  { variante: 'site', linkWhatsapp: undefined, prioritario: false },
)

const emit = defineEmits<{ comprar: [id: string] }>()

function caminhoSeloFrete(): string {
  return caminhoDoSeloFrete(props.produto.frete?.regiao)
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
        :loading="prioritario ? undefined : 'lazy'"
        :fetchpriority="prioritario ? 'high' : undefined"
      />
    </div>
    <div class="ts-card__corpo">
      <h2 class="ts-card__nome">
        <template v-if="variante === 'loja'">{{ produto.nome }}</template>
        <a v-else :href="rotas.produto(produto)">{{ produto.nome }}</a>
      </h2>
      <div v-if="produto.nota !== undefined" class="ts-card__avaliacao">
        <span class="ts-estrelas" role="img" :aria-label="textoDaAvaliacao(produto)">
          <Icone
            v-for="estrela in 5"
            :key="estrela"
            :nome="estrela <= Math.round(produto.nota) ? 'star-cheia' : 'star'"
            :class="{ 'ts-estrela--vazia': estrela > Math.round(produto.nota) }"
          />
        </span>
      </div>
      <div v-if="variante === 'loja' && produto.preco" class="ts-preco">
        <div class="ts-preco__prazo">
          <strong class="ts-preco__valor">{{ produto.preco.parcelado.total.formatar() }}</strong>
          <span class="ts-preco__rotulo"
            >em até
            <strong
              >{{ produto.preco.parcelado.parcelas }}x de
              {{ produto.preco.parcelado.valorParcela.formatar() }}</strong
            >
            sem juros</span
          >
        </div>
        <p class="ts-preco__vista">
          <span
            ><strong>{{ produto.preco.aVista.valor.formatar() }}</strong> à vista</span
          >
          <span class="ts-preco__rotulo"
            >{{ produto.preco.aVista.descontoPercentual }}% de desconto em compras na loja</span
          >
        </p>
      </div>
      <div v-else-if="podeComprar(produto) && produto.preco" class="ts-preco">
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
      <div v-if="produto.frete && variante !== 'loja'" class="ts-card__frete">
        <img
          class="ts-selo-frete"
          :src="caminhoSeloFrete()"
          width="196"
          height="44"
          loading="lazy"
          :alt="seloFrete(produto)"
        />
      </div>
      <div v-if="variante === 'loja'" class="ts-card__acao">
        <a
          class="ts-btn ts-btn--whatsapp ts-btn--block"
          :href="linkWhatsapp"
          rel="noopener"
          :aria-label="`Pedir no WhatsApp: ${produto.nome}`"
          >Pedir no WhatsApp</a
        >
      </div>
      <div v-else class="ts-card__acao">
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
