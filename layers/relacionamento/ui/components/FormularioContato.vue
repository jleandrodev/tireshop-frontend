<script setup lang="ts">
import { useMedicao } from '#layers/shared'
import { nextTick, reactive, ref, useTemplateRef } from 'vue'
import {
  ASSUNTOS_DO_CONTATO,
  MENSAGEM_MAXIMA,
  type DadosDoContato,
} from '../../domain/mensagem-de-contato'
import { useRelacionamento } from '../composables/use-relacionamento'

// T-1448 · REQ-14-17 (P25, bloco 3): o contato por escrito. Os erros ficam ligados a cada campo e
// o foco vai ao primeiro; falha de envio mantém o texto; a confirmação substitui o formulário.
// Nada vai para o armazenamento do navegador. O reCAPTCHA do briefing depende de chave do cliente
// (docs/pendencias.md).
defineProps<{ hrefPrivacidade: string }>()

// T-1712 · REQ-17-03: o envio aceito conta como contato; nada do que foi digitado vai junto.
const medidor = useMedicao()
const { enviarContato } = useRelacionamento()

const VAZIO: DadosDoContato = {
  nome: '',
  email: '',
  telefone: '',
  assunto: '',
  numeroPedido: '',
  mensagem: '',
}
const dados = reactive({ ...VAZIO })
const erros = ref<Record<string, string>>({})
const falhaGeral = ref('')
const confirmacao = ref('')
const enviando = ref(false)
const painel = useTemplateRef<HTMLElement>('painel')

async function aoEnviar(evento: Event): Promise<void> {
  if (enviando.value) return
  const formulario = evento.target as HTMLFormElement
  erros.value = {}
  falhaGeral.value = ''
  enviando.value = true
  try {
    const resultado = await enviarContato({ ...dados })
    if (resultado.ok) {
      medidor.registrar({ nome: 'generate_lead', formulario: 'contato' })
      confirmacao.value = resultado.valor.mensagem
      Object.assign(dados, VAZIO)
      await nextTick()
      painel.value?.focus()
      return
    }
    if (resultado.erro.tipo !== 'ErroDeValidacao') {
      falhaGeral.value = 'Não deu para enviar agora. Tente de novo ou chame no WhatsApp.'
      return
    }
    erros.value = Object.fromEntries(resultado.erro.campos.map((c) => [c.campo, c.mensagem]))
    await nextTick()
    formulario.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <div v-if="confirmacao" ref="painel" class="ts-form__sucesso" role="status" tabindex="-1">
    <p>{{ confirmacao }}</p>
    <button type="button" class="ts-btn ts-btn--outline" @click="confirmacao = ''">
      Enviar outra mensagem
    </button>
  </div>
  <form v-else class="ts-form" novalidate @submit.prevent="aoEnviar">
    <p v-if="falhaGeral" class="ts-form__falha" role="alert">{{ falhaGeral }}</p>
    <Campo v-slot="controle" rotulo="Nome" :erro="erros.nome">
      <input v-bind="controle" v-model="dados.nome" name="nome" type="text" autocomplete="name" />
    </Campo>
    <div class="ts-form__linha">
      <Campo v-slot="controle" rotulo="E-mail" :erro="erros.email">
        <input
          v-bind="controle"
          v-model="dados.email"
          name="email"
          type="email"
          autocomplete="email"
        />
      </Campo>
      <Campo v-slot="controle" rotulo="Telefone com DDD" :erro="erros.telefone">
        <input
          v-bind="controle"
          v-model="dados.telefone"
          name="telefone"
          type="tel"
          autocomplete="tel-national"
        />
      </Campo>
    </div>
    <div class="ts-form__linha">
      <Campo v-slot="controle" rotulo="Assunto" :erro="erros.assunto">
        <select v-bind="controle" v-model="dados.assunto" name="assunto">
          <option value="" disabled>Escolha</option>
          <option
            v-for="assunto in ASSUNTOS_DO_CONTATO"
            :key="assunto.valor"
            :value="assunto.valor"
          >
            {{ assunto.rotulo }}
          </option>
        </select>
      </Campo>
      <Campo v-slot="controle" rotulo="Número do pedido (opcional)">
        <input v-bind="controle" v-model="dados.numeroPedido" name="numeroPedido" type="text" />
      </Campo>
    </div>
    <Campo v-slot="controle" rotulo="Mensagem" :erro="erros.mensagem">
      <textarea
        v-bind="controle"
        v-model="dados.mensagem"
        name="mensagem"
        rows="6"
        :maxlength="MENSAGEM_MAXIMA"
      />
    </Campo>
    <p class="ts-form__nota">
      Usamos estes dados só para responder.
      <a class="ts-link" :href="hrefPrivacidade">Política de privacidade</a>
    </p>
    <Botao type="submit" variante="acao" :carregando="enviando">Enviar mensagem</Botao>
  </form>
</template>
