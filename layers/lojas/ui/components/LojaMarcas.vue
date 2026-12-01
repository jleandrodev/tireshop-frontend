<script setup lang="ts">
import { computed } from 'vue'
import type { Loja } from '../../domain/loja'

// T-1223 · REQ-12-16 (RNF-02): as marcas que a loja trabalha, em guias (`Guias` do kernel, na
// variante `guias` do protótipo), na ordem do domínio (`loja.gruposDeMarcas()`: pneus, freios,
// suspensão, filtros, óleo, outras; grupo vazio não vira guia) e com **Pneus aberto**
// (`grupoInicialDeMarcas`). Cada guia mostra a contagem; todo item é um logo com o nome no `alt`.
// Sem grupo nenhum, a seção some.
const props = defineProps<{ loja: Loja }>()

const grupos = computed(() => props.loja.gruposDeMarcas())
const guias = computed(() =>
  grupos.value.map((grupo) => ({
    id: grupo.grupo,
    rotulo: grupo.rotulo,
    contagem: grupo.marcas.length,
  })),
)
const inicial = computed(() => props.loja.grupoInicialDeMarcas())
</script>

<template>
  <section
    v-if="grupos.length && inicial"
    id="marcas-loja"
    class="ts-secao"
    aria-labelledby="t-marcas-loja"
  >
    <div class="ts-container">
      <div class="ts-secao__cabeca">
        <h2 id="t-marcas-loja" class="ts-secao__titulo">Marcas que a loja trabalha</h2>
      </div>
      <Guias
        :guias="guias"
        v-bind="{ ariaLabel: 'Tipos de marca' }"
        :guia-inicial="inicial"
        variante="guias"
      >
        <template v-for="grupo in grupos" :key="grupo.grupo" #[grupo.grupo]>
          <ul class="ts-marcas-loja__logos">
            <li v-for="marca in grupo.marcas" :key="marca.nome">
              <img
                :src="marca.logo.src"
                :width="marca.logo.largura"
                :height="marca.logo.altura"
                :alt="marca.nome"
                loading="lazy"
              />
            </li>
          </ul>
        </template>
      </Guias>
    </div>
  </section>
</template>
