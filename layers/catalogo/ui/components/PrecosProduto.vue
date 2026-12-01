<script setup lang="ts">
import type { Preco } from '../../domain/preco'
import type { FormaDePagamento } from '../../domain/produto'

// T-0420 · REQ-04-05, REQ-04-06 (RT46, A8): total em até 12x e à vista lado a lado, com a mesma
// classe de tamanho (`ts-compra__preco strong`); o preço anterior só em promoção. "Ver todas as
// formas de pagamento" lista as linhas que a API mandou, na ordem recebida. Nenhum valor é
// calculado aqui: o componente só formata o que veio pronto.
defineProps<{ preco: Preco; formasPagamento: readonly FormaDePagamento[] }>()

function valorDaForma(forma: FormaDePagamento): string {
  const valor = forma.valorParcela.formatar()
  return forma.parcelas === 1 ? valor : `${forma.parcelas}x de ${valor}`
}

/** Desconto vai entre parênteses ("(3% de desconto)"); "sem juros" vai solto, como no protótipo. */
function observacaoDaForma(forma: FormaDePagamento): string | undefined {
  if (!forma.observacao) return undefined
  return /desconto/i.test(forma.observacao) ? `(${forma.observacao})` : forma.observacao
}
</script>

<template>
  <p v-if="preco.de" class="ts-preco__de">
    <span class="ts-sr-only">Preço anterior: </span>{{ preco.de.formatar() }}
  </p>
  <div class="ts-compra__precos">
    <div class="ts-compra__preco">
      <strong class="ts-num">{{ preco.parcelado.total.formatar() }}</strong>
      <span
        >em até
        <b>{{ preco.parcelado.parcelas }}x de {{ preco.parcelado.valorParcela.formatar() }}</b>
        sem juros</span
      >
    </div>
    <div class="ts-compra__preco ts-compra__preco--vista">
      <strong class="ts-num">{{ preco.aVista.valor.formatar() }}</strong>
      <span
        ><b>à vista</b
        ><template v-if="preco.aVista.descontoPercentual > 0"
          >, com {{ preco.aVista.descontoPercentual }}% de desconto</template
        >
        no Pix, boleto ou 1x no cartão</span
      >
    </div>
  </div>
  <details v-if="formasPagamento.length > 0" class="ts-compra__tabela">
    <summary>Ver todas as formas de pagamento</summary>
    <table class="ts-tabela ts-tabela--parcelas">
      <tbody>
        <tr v-for="forma in formasPagamento" :key="forma.rotulo">
          <td>{{ forma.rotulo }}</td>
          <td class="ts-num">
            {{ valorDaForma(forma) }}
            <small v-if="observacaoDaForma(forma)">{{ observacaoDaForma(forma) }}</small>
          </td>
        </tr>
      </tbody>
    </table>
  </details>
</template>
