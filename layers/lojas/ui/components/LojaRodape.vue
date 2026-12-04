<script setup lang="ts">
import { computed } from 'vue'
import {
  formatarNumeroDeWhatsapp,
  linkDeTelefone,
  linkDoWhatsapp,
  rotas,
  useConsentimento,
} from '#layers/shared'
import type { Loja } from '../../domain/loja'

// T-1217 · REQ-12-20 (ADR 0009): o rodapé curto da página de loja (`rodape-loja.html.j2`): só os
// dados da própria loja — nome, redes, endereço, CNPJ (quando há), horário, telefone e os
// WhatsApps que não repetem o telefone (`whatsappsAlemDoTelefone`, regra do domínio). O único
// link interno é a Política de Privacidade (exceção registrada nas Pendências). Sem newsletter nem
// texto fiscal do site.
const props = defineProps<{ loja: Loja }>()
const { reabrir } = useConsentimento()

const telefone = computed(() => props.loja.contato.telefone.split('/')[0]!.trim())
</script>

<template>
  <footer class="ts-rodapeloja ts-on-ink">
    <div class="ts-container ts-rodapeloja__grade">
      <div class="ts-rodapeloja__marca">
        <img
          src="/img/logo-tireshop-sobre-preto.svg"
          width="147"
          height="40"
          alt="TireShop Autocenter"
          loading="lazy"
        />
        <p>TireShop Autocenter {{ loja.cidade }}</p>
        <ul
          v-if="loja.contato.instagram || loja.contato.facebook"
          class="ts-redes"
          aria-label="Redes sociais"
        >
          <li v-if="loja.contato.instagram">
            <a
              :href="loja.contato.instagram"
              rel="noopener"
              :aria-label="`Instagram da TireShop ${loja.cidade}`"
              ><Icone nome="instagram"
            /></a>
          </li>
          <li v-if="loja.contato.facebook">
            <a :href="loja.contato.facebook" rel="noopener" aria-label="TireShop no Facebook"
              ><Icone nome="facebook"
            /></a>
          </li>
        </ul>
      </div>
      <div>
        <p class="ts-rodapeloja__titulo">Endereço</p>
        <address>{{ loja.endereco.linhas()[0] }}<br />{{ loja.endereco.linhas()[1] }}</address>
        <p v-if="loja.cnpj" class="ts-rodapeloja__cnpj">CNPJ {{ loja.cnpj }}</p>
      </div>
      <div>
        <p class="ts-rodapeloja__titulo">Horário e contato</p>
        <p class="ts-rodapeloja__horario">
          <template v-for="(linha, indice) in loja.horario.linhas" :key="indice"
            ><br v-if="indice > 0" />{{ linha }}</template
          >
        </p>
        <p class="ts-rodapeloja__contato">
          <a :href="linkDeTelefone(telefone)">{{ telefone }}</a><template
            v-for="numero in loja.contato.whatsappsAlemDoTelefone()"
            :key="numero"
          >
            ·
            <a :href="linkDoWhatsapp(numero)"
              >WhatsApp {{ formatarNumeroDeWhatsapp(numero) }}</a
            ></template
          >
        </p>
      </div>
      <div>
        <p class="ts-rodapeloja__titulo">Informações</p>
        <ul class="ts-rodapeloja__links">
          <li><a :href="rotas.politica('privacidade')">Política de Privacidade</a></li>
          <li>
            <button type="button" class="ts-rodape__cookies" @click="reabrir">
              Preferências de cookies
            </button>
          </li>
        </ul>
      </div>
    </div>
  </footer>
</template>
