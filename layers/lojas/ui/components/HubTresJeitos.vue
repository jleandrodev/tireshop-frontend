<script setup lang="ts">
import { computed } from 'vue'

// T-1214 · REQ-12-03: "Três jeitos de comprar" no hub — receber em casa; montar em oficina
// conveniada (que não é ponto de retirada, com o regulamento); ir a uma das lojas, dizendo em quais
// dá para agendar pelo site (`HubDeLojas.cidadesComAgendamento()`, na ordem do hub). O texto é o do
// protótipo (`lojas.html.j2`), fixo no frontend até a API mandar (Pendências, "Três jeitos de
// comprar"). Passos em H3 sob o H2 da seção.
const REGULAMENTO = 'https://www.tireshop.com.br/EntregaLojaFisica'

const props = defineProps<{ cidadesComAgendamento: readonly string[]; totalDeLojas: number }>()

function emLista(itens: readonly string[]): string {
  if (itens.length <= 1) return itens.join('')
  return `${itens.slice(0, -1).join(', ')} e ${itens[itens.length - 1]}`
}

const agendamento = computed(() =>
  props.cidadesComAgendamento.length > 0
    ? ` Em ${emLista(props.cidadesComAgendamento)} dá para agendar pelo site.`
    : '',
)
</script>

<template>
  <section class="ts-secao ts-secao--cinza" aria-labelledby="t-como">
    <div class="ts-container">
      <div class="ts-secao__cabeca">
        <h2 id="t-como" class="ts-secao__titulo">Três jeitos de comprar</h2>
      </div>
      <ol class="ts-tres">
        <li>
          <span class="ts-passos__n" aria-hidden="true">1</span>
          <h3>Compre no site e receba em casa</h3>
          <p>
            Entrega em todo o Brasil, com frete grátis para o Sul e o Sudeste acima de R$ 1.000. O
            prazo aparece pelo CEP.
          </p>
        </li>
        <li>
          <span class="ts-passos__n" aria-hidden="true">2</span>
          <h3>Compre no site e monte em uma oficina conveniada</h3>
          <p>
            Você escolhe a oficina no fechamento do pedido e agenda a montagem com ela. A oficina
            não é ponto de retirada.
            <a class="ts-link" :href="REGULAMENTO">Regulamento</a>
          </p>
        </li>
        <li>
          <span class="ts-passos__n" aria-hidden="true">3</span>
          <h3>Venha a uma das {{ totalDeLojas }} lojas</h3>
          <p>
            Compre e instale na hora, com alinhamento e balanceamento no mesmo lugar.{{
              agendamento
            }}
          </p>
        </li>
      </ol>
    </div>
  </section>
</template>
