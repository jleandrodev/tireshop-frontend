<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from 'vue'
import { linhasDoEndereco, type EnderecoDaConta } from '../../domain/endereco'
import { useConta } from '../composables/use-conta'

// T-1442 · REQ-14-12 (P14): os endereços salvos, com incluir, editar e remover (com confirmação
// na própria linha). Quem busca a primeira lista é a página.
const props = defineProps<{ enderecos: readonly EnderecoDaConta[] }>()
const emit = defineEmits<{ mudou: [enderecos: readonly EnderecoDaConta[]] }>()

const { removerEndereco } = useConta()
const emEdicao = ref<EnderecoDaConta | 'novo'>()
const aRemover = ref<string>()
const aviso = ref('')
const falhaAoRemover = ref('')
const botaoNovo = useTemplateRef<HTMLButtonElement>('botaoNovo')

async function focarNovo(): Promise<void> {
  await nextTick()
  botaoNovo.value?.focus()
}

async function aoSalvar(lista: readonly EnderecoDaConta[]): Promise<void> {
  emEdicao.value = undefined
  aviso.value = 'Endereço salvo.'
  emit('mudou', lista)
  await focarNovo()
}

async function remover(id: string): Promise<void> {
  falhaAoRemover.value = ''
  const resultado = await removerEndereco(id)
  aRemover.value = undefined
  if (!resultado.ok) {
    falhaAoRemover.value = 'Não deu para remover agora. Tente de novo.'
    return
  }
  aviso.value = 'Endereço removido.'
  emit('mudou', resultado.valor)
  await focarNovo()
}

function abrir(alvo: EnderecoDaConta | 'novo'): void {
  aviso.value = ''
  emEdicao.value = alvo
}

function chaveDoFormulario(): string {
  return emEdicao.value === 'novo' ? 'novo' : (emEdicao.value?.id ?? '')
}
</script>

<template>
  <div class="ts-enderecos">
    <p class="ts-form__sucesso" role="status">{{ aviso }}</p>
    <p v-if="falhaAoRemover" class="ts-form__falha" role="alert">{{ falhaAoRemover }}</p>
    <p v-if="props.enderecos.length === 0" class="ts-conta__vazio">
      Você ainda não tem endereço salvo.
    </p>
    <ul v-else class="ts-enderecos__lista">
      <li v-for="endereco in props.enderecos" :key="endereco.id" class="ts-endereco">
        <p class="ts-endereco__apelido">
          {{ endereco.apelido }}
          <span v-if="endereco.principal" class="ts-endereco__principal">Principal</span>
        </p>
        <p>{{ endereco.destinatario }}</p>
        <p v-for="linha in linhasDoEndereco(endereco)" :key="linha">{{ linha }}</p>
        <div v-if="aRemover === endereco.id" class="ts-endereco__acoes">
          <span>Remover este endereço?</span>
          <button type="button" class="ts-btn ts-btn--ink" @click="remover(endereco.id)">
            Sim, remover
          </button>
          <button type="button" class="ts-btn ts-btn--outline" @click="aRemover = undefined">
            Não
          </button>
        </div>
        <div v-else class="ts-endereco__acoes">
          <button
            type="button"
            class="ts-btn ts-btn--outline"
            :aria-label="`Editar o endereço ${endereco.apelido}`"
            @click="abrir(endereco)"
          >
            Editar
          </button>
          <button
            type="button"
            class="ts-endereco__remover"
            :aria-label="`Remover o endereço ${endereco.apelido}`"
            @click="aRemover = endereco.id"
          >
            <Icone nome="trash-2" />Remover
          </button>
        </div>
      </li>
    </ul>
    <FormularioDeEndereco
      v-if="emEdicao"
      :key="chaveDoFormulario()"
      :endereco="emEdicao === 'novo' ? undefined : emEdicao"
      @salvo="aoSalvar"
      @cancelar="emEdicao = undefined"
    />
    <button v-else ref="botaoNovo" type="button" class="ts-btn ts-btn--ink" @click="abrir('novo')">
      <Icone nome="plus" />Novo endereço
    </button>
  </div>
</template>
