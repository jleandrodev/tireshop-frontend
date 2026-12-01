<script setup lang="ts">
import type { Loja } from '../../domain/loja'

// T-1222 · REQ-12-15: os serviços da loja em grade (`loja.html.j2`, classes `ts-servicos` e
// `ts-servico*`), com foto, nome em H3 e texto. A foto é decorativa (o nome já diz o serviço).
// Serviço sem foto ou sem texto mostra o que tem. Sem serviços, a seção some.
defineProps<{ loja: Loja }>()
</script>

<template>
  <section
    v-if="loja.servicos.length"
    id="servicos"
    class="ts-secao ts-secao--cinza"
    aria-labelledby="t-servicos"
  >
    <div class="ts-container">
      <div class="ts-secao__cabeca">
        <div>
          <h2 id="t-servicos" class="ts-secao__titulo">Serviços da loja de {{ loja.cidade }}</h2>
          <p class="ts-secao__intro">
            Tudo que a unidade faz, com a equipe e os equipamentos próprios.
          </p>
        </div>
      </div>
      <ul class="ts-servicos">
        <li v-for="servico in loja.servicos" :key="servico.nome" class="ts-servico">
          <img
            v-if="servico.foto"
            :src="servico.foto.src"
            :width="servico.foto.largura"
            :height="servico.foto.altura"
            loading="lazy"
            alt=""
          />
          <div class="ts-servico__corpo">
            <h3>{{ servico.nome }}</h3>
            <p v-if="servico.texto">{{ servico.texto }}</p>
          </div>
        </li>
      </ul>
    </div>
  </section>
</template>
