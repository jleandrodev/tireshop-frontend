<script setup lang="ts">
import { computed } from 'vue'
import { formatarNumeroDeWhatsapp, linkDeTelefone, linkDoWhatsapp } from '#layers/shared'
import type { Loja } from '../../domain/loja'

// T-1220 · REQ-12-13, REQ-12-21: logo abaixo da abertura, os quatro cards da loja (`loja.html.j2`,
// classes `ts-loja-info*`): Endereço (com "Como chegar"), Horário, Telefone e WhatsApp e Orçamento.
// Os WhatsApps que repetem o telefone não aparecem — a regra é do domínio
// (`whatsappsAlemDoTelefone`), não deste componente. Nenhum texto promete cobrir oferta nem manda
// para a loja online (pedido de 23/11).
const props = defineProps<{ loja: Loja }>()

const telefone = computed(() => props.loja.contato.telefone.split('/')[0]!.trim())
</script>

<template>
  <section class="ts-secao ts-secao--info" aria-label="Endereço, horário, telefone e orçamento">
    <div class="ts-container">
      <ul class="ts-loja-info">
        <li class="ts-loja-info__card">
          <p class="ts-loja-info__rotulo"><Icone nome="map-pin" />Endereço</p>
          <address>{{ loja.endereco.linhas()[0] }}<br />{{ loja.endereco.linhas()[1] }}</address>
          <a class="ts-btn ts-btn--outline" :href="loja.mapa.link" rel="noopener"
            ><Icone nome="map-pin" />Como chegar</a
          >
        </li>
        <li class="ts-loja-info__card">
          <p class="ts-loja-info__rotulo"><Icone nome="store" />Horário</p>
          <p class="ts-loja-info__valor">
            <template v-for="(linha, indice) in loja.horario.linhas" :key="indice"
              ><br v-if="indice > 0" />{{ linha }}</template
            >
          </p>
        </li>
        <li class="ts-loja-info__card">
          <p class="ts-loja-info__rotulo"><Icone nome="phone" />Telefone e WhatsApp</p>
          <p class="ts-loja-info__valor">
            <a class="ts-num" :href="linkDeTelefone(telefone)">{{ telefone }}</a><template
              v-for="numero in loja.contato.whatsappsAlemDoTelefone()"
              :key="numero"
              ><br /><a class="ts-num" :href="linkDoWhatsapp(numero)"
                >WhatsApp {{ formatarNumeroDeWhatsapp(numero) }}</a
              ></template
            >
          </p>
        </li>
        <li class="ts-loja-info__card">
          <p class="ts-loja-info__rotulo"><Icone nome="file-text" />Orçamento</p>
          <p class="ts-loja-info__valor">Peça um orçamento sem compromisso.</p>
          <a class="ts-btn ts-btn--outline" :href="loja.orcamentoUrl"
            ><Icone nome="file-text" />Solicite um orçamento</a
          >
        </li>
      </ul>
    </div>
  </section>
</template>
