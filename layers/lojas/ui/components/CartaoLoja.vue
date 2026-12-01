<script setup lang="ts">
import { formatarTelefone, linkDeTelefone, rotas } from '#layers/shared'
import type { LojaResumo } from '../../domain/loja-resumo'

// T-1213 · REQ-12-28 (spec 12): o cartão compacto de loja — foto, cidade e UF, endereço, horário,
// telefone e "Ver a loja" —, usado pela seção de lojas da Home (módulo 09). Classes `ts-loja*` do
// protótipo (`partials/loja-cartao.html.j2`), sem CSS novo. Recebe o resumo pronto: não busca nada.
defineProps<{ loja: LojaResumo }>()
</script>

<template>
  <article class="ts-loja">
    <img
      class="ts-loja__foto"
      :src="loja.foto.src"
      :width="loja.foto.largura"
      :height="loja.foto.altura"
      loading="lazy"
      :alt="loja.foto.alt"
    />
    <div class="ts-loja__corpo">
      <h3>
        {{ loja.cidade }} <span class="ts-loja__uf">{{ loja.uf }}</span>
      </h3>
      <address>{{ loja.endereco.logradouro }}</address>
      <p class="ts-loja__horario">
        <template v-for="(linha, indice) in loja.horario.linhas" :key="linha"
          ><br v-if="indice > 0" />{{ linha }}</template
        >
      </p>
      <a class="ts-loja__tel ts-num" :href="linkDeTelefone(loja.contato.telefone)">{{
        formatarTelefone(loja.contato.telefone)
      }}</a>
      <a class="ts-btn ts-btn--brand ts-btn--block ts-loja__btn" :href="rotas.loja(loja.slug)"
        ><Icone nome="store" />Ver a loja</a
      >
    </div>
  </article>
</template>
