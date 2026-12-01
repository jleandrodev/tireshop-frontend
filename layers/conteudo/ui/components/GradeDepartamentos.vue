<script setup lang="ts">
import type { Departamento } from '../../domain/navegacao'
import { iconeDoDepartamento } from '../icone-do-departamento'

// T-0910 · REQ-09-07: "Pneus para cada tipo de veículo" — um link por departamento, com ícone
// decorativo, nome e o resumo dos aros (classes `ts-dep*`). Os departamentos chegam por prop: a
// página passa os da navegação, que o layout já buscou (`useNavegacao`). Sem departamentos (ou
// com a navegação em erro), o bloco some.
defineProps<{ departamentos: readonly Departamento[] }>()
</script>

<template>
  <section
    v-if="departamentos.length"
    id="departamentos"
    class="ts-secao ts-secao--cinza"
    aria-labelledby="t-deps"
  >
    <div class="ts-container">
      <div class="ts-secao__cabeca">
        <h2 id="t-deps" class="ts-secao__titulo">Pneus para cada tipo de veículo</h2>
      </div>
      <ul class="ts-deps">
        <li v-for="departamento in departamentos" :key="departamento.slug">
          <component
            :is="departamento.href ? 'a' : 'div'"
            class="ts-dep"
            :href="departamento.href ?? undefined"
          >
            <svg aria-hidden="true">
              <use :href="`#i-${iconeDoDepartamento(departamento.icone)}`" />
            </svg>
            <strong>{{ departamento.nome }}</strong><span>{{ departamento.resumoAros }}</span>
          </component>
        </li>
      </ul>
    </div>
  </section>
</template>
