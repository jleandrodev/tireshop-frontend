<script setup lang="ts">
import { classificarHref, linkDoWhatsapp, rotas } from '#layers/shared'
import {
  linksVisiveis,
  temAros,
  tipoDoItemDeMenu,
  type Departamento,
  type Link,
  type Marca,
} from '../../domain/navegacao'
import { iconeDoDepartamento } from '../icone-do-departamento'

// T-0209 · REQ-02-09 (RF-01, RNF-02): a gaveta do celular — Departamentos e cada departamento em
// acordeão (`<details>`, como o `MegaMenu` do computador); Lojas, aqui, é um link simples.
// T-1508 · REQ-15-03: Marcas é um acordeão com a página de cada uma.
// T-1439 · REQ-14-09: a lista de conta leva ao login; com alguém na conta, à conta e a "Sair".
defineProps<{
  aberto: boolean
  departamentos: readonly Departamento[]
  menu: readonly Link[]
  marcas: readonly Marca[]
  ajuda: readonly Link[]
  telefone: string
  whatsapp: string
  atendimento: string
  extras?: readonly Link[]
  primeiroNomeDoCliente?: string
}>()
const emit = defineEmits<{ fechar: []; sair: [] }>()

function sair(): void {
  emit('sair')
  emit('fechar')
}
</script>

<template>
  <Dialogo
    class="ts-menu"
    :aberto="aberto"
    rotulo="Menu"
    rotulo-fechar="Fechar o menu"
    variante="esquerda"
    :fechar-acima-de="900"
    @fechar="emit('fechar')"
  >
    <template #marca>
      <span class="ts-menu__logo"
        ><img src="/img/logo-tireshop.svg" width="147" height="40" alt="TireShop"
      /></span>
    </template>
    <nav aria-label="Principal no celular">
      <ul class="ts-menu__lista">
        <li>
          <details class="ts-menu__grupo">
            <summary>
              Departamentos
              <Icone nome="chevron-down" />
            </summary>
            <ul class="ts-menu__sublista">
              <li v-for="departamento in departamentos" :key="departamento.slug">
                <details class="ts-menu__sub">
                  <summary>
                    <Icone class="ts-menu__icone" :nome="iconeDoDepartamento(departamento.icone)" />
                    {{ departamento.nome }}
                    <Icone nome="chevron-down" />
                  </summary>
                  <ul v-if="temAros(departamento)" class="ts-menu__aros">
                    <li>
                      <NuxtLink
                        v-if="classificarHref(departamento.href) === 'interno'"
                        :to="departamento.href!"
                        @click="emit('fechar')"
                      >
                        Todos os pneus de {{ departamento.nome.toLowerCase() }}
                      </NuxtLink>
                      <a
                        v-else-if="departamento.href"
                        :href="departamento.href"
                        target="_blank"
                        rel="noopener noreferrer"
                        @click="emit('fechar')"
                      >
                        Todos os pneus de {{ departamento.nome.toLowerCase() }}
                      </a>
                    </li>
                    <li v-for="aro in departamento.aros" :key="aro.aro">
                      <NuxtLink
                        v-if="classificarHref(aro.href) === 'interno'"
                        :to="aro.href!"
                        @click="emit('fechar')"
                      >
                        Aro {{ aro.aro }}
                      </NuxtLink>
                      <a
                        v-else-if="aro.href"
                        :href="aro.href"
                        target="_blank"
                        rel="noopener noreferrer"
                        @click="emit('fechar')"
                      >
                        Aro {{ aro.aro }}
                      </a>
                    </li>
                  </ul>
                  <p v-else class="ts-menu__aviso">{{ departamento.resumoAros }}</p>
                </details>
              </li>
              <li v-for="extra in linksVisiveis(extras ?? [])" :key="extra.rotulo">
                <NuxtLink
                  v-if="classificarHref(extra.href) === 'interno'"
                  :to="extra.href"
                  class="ts-menu__link"
                  @click="emit('fechar')"
                >
                  {{ extra.rotulo }}
                </NuxtLink>
                <a
                  v-else
                  :href="extra.href"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="ts-menu__link"
                  @click="emit('fechar')"
                >
                  {{ extra.rotulo }}
                </a>
              </li>
            </ul>
          </details>
        </li>
        <li v-for="item in menu" :key="item.rotulo">
          <details
            v-if="tipoDoItemDeMenu(item) === 'marcas' && marcas.length"
            class="ts-menu__grupo ts-menu__marcas"
          >
            <summary>
              {{ item.rotulo }}
              <Icone nome="chevron-down" />
            </summary>
            <ul class="ts-menu__sublista">
              <li v-for="marca in marcas" :key="marca.slug">
                <NuxtLink
                  v-if="classificarHref(marca.href) === 'interno'"
                  :to="marca.href!"
                  class="ts-menu__link"
                  @click="emit('fechar')"
                >
                  {{ marca.nome }}
                </NuxtLink>
                <a
                  v-else-if="marca.href"
                  :href="marca.href"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="ts-menu__link"
                  @click="emit('fechar')"
                >
                  {{ marca.nome }}
                </a>
              </li>
              <li>
                <NuxtLink :to="item.href!" class="ts-menu__link" @click="emit('fechar')">
                  Ver todas as marcas
                </NuxtLink>
              </li>
            </ul>
          </details>
          <NuxtLink
            v-else-if="classificarHref(item.href) === 'interno'"
            :to="item.href!"
            @click="emit('fechar')"
          >
            {{ item.rotulo }}
            <Icone nome="chevron-right" />
          </NuxtLink>
          <a
            v-else-if="item.href"
            :href="item.href"
            target="_blank"
            rel="noopener noreferrer"
            @click="emit('fechar')"
          >
            {{ item.rotulo }}
            <Icone nome="chevron-right" />
          </a>
        </li>
      </ul>

      <details class="ts-menu__grupo">
        <summary>
          Ajuda para escolher
          <Icone nome="chevron-down" />
        </summary>
        <ul class="ts-menu__sublista">
          <li v-for="link in linksVisiveis(ajuda)" :key="link.rotulo">
            <NuxtLink
              v-if="classificarHref(link.href) === 'interno'"
              :to="link.href"
              class="ts-menu__link"
              @click="emit('fechar')"
            >
              {{ link.rotulo }}
            </NuxtLink>
            <a
              v-else
              :href="link.href"
              target="_blank"
              rel="noopener noreferrer"
              class="ts-menu__link"
              @click="emit('fechar')"
            >
              {{ link.rotulo }}
            </a>
          </li>
        </ul>
      </details>

      <ul class="ts-menu__lista ts-menu__lista--conta">
        <template v-if="primeiroNomeDoCliente">
          <li>
            <NuxtLink :to="rotas.minhaConta()" @click="emit('fechar')">
              <Icone nome="user" />
              Minha conta ({{ primeiroNomeDoCliente }})
            </NuxtLink>
          </li>
          <li>
            <button type="button" @click="sair">
              <Icone nome="lock" />
              Sair
            </button>
          </li>
        </template>
        <li v-else>
          <NuxtLink :to="rotas.entrar()" @click="emit('fechar')">
            <Icone nome="user" />
            Entrar ou criar conta
          </NuxtLink>
        </li>
      </ul>
    </nav>
    <div class="ts-menu__rodape">
      <a
        class="ts-btn ts-btn--whatsapp ts-btn--block"
        :href="linkDoWhatsapp(whatsapp)"
        @click="emit('fechar')"
      >
        <Icone nome="whatsapp" />
        WhatsApp {{ telefone }}
      </a>
      <p>{{ atendimento }}</p>
    </div>
  </Dialogo>
</template>
