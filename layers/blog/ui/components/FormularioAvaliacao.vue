<script setup lang="ts">
import { nextTick, onMounted, reactive, ref, useTemplateRef } from 'vue'
import { useMedicao } from '#layers/shared'
import { COMENTARIO_MAXIMO, NOME_MAXIMO } from '../../domain/avaliacao-do-artigo'
import { useEnvioDeAvaliacao } from '../composables/use-blog'

// T-1618 · REQ-16-05 (RNF-08): nota e comentário de visitante, sem conta. Erro junto do campo, com
// foco no primeiro; falha de envio mantém o que foi digitado; a confirmação avisa da moderação.
// Nada vai para o armazenamento do navegador. T-1802 · REQ-18-05: `website` é um campo-isca, fora da
// tela e fora do teclado e dos leitores de tela; envio com ele preenchido recebe a mesma resposta e
// não sai do navegador. O domínio recusa links e envio em menos de 3 s desde que o formulário abriu.
const props = defineProps<{ slug: string; hrefPrivacidade: string }>()

const { avaliar } = useEnvioDeAvaliacao()
const medidor = useMedicao()

const VAZIO = { nome: '', email: '', nota: null as number | null, comentario: '' }
const dados = reactive({ ...VAZIO })
const isca = ref('')
const abertoEm = ref(0)
onMounted(() => {
  abertoEm.value = Date.now()
})
const erros = ref<Record<string, string>>({})
const falhaGeral = ref('')
const confirmacao = ref('')
const enviando = ref(false)
const painel = useTemplateRef<HTMLElement>('painel')

const CONFIRMACAO_DA_ISCA =
  'Recebemos a sua avaliação. Ela aparece aqui depois de passar pela moderação.'

async function confirmar(mensagem: string): Promise<void> {
  confirmacao.value = mensagem
  Object.assign(dados, VAZIO)
  await nextTick()
  painel.value?.focus()
}

async function aoEnviar(evento: Event): Promise<void> {
  if (enviando.value) return
  const formulario = evento.target as HTMLFormElement
  erros.value = {}
  falhaGeral.value = ''
  if (isca.value) return confirmar(CONFIRMACAO_DA_ISCA)
  enviando.value = true
  try {
    const resultado = await avaliar(props.slug, { ...dados, renderizadoEm: abertoEm.value })
    if (resultado.ok) {
      // T-1713: só a nota e o artigo; o nome, o e-mail e o comentário ficam de fora.
      medidor.registrar({ nome: 'avaliacao_enviada', artigo: props.slug, nota: dados.nota! })
      return await confirmar(resultado.valor.mensagem)
    }
    if (resultado.erro.tipo !== 'ErroDeValidacao') {
      falhaGeral.value = 'Não deu para enviar agora. Tente de novo em alguns minutos.'
      return
    }
    erros.value = Object.fromEntries(resultado.erro.campos.map((c) => [c.campo, c.mensagem]))
    falhaGeral.value = erros.value.geral ?? ''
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
  </div>
  <form v-else class="ts-form" novalidate @submit.prevent="aoEnviar">
    <p v-if="falhaGeral" class="ts-form__falha" role="alert">{{ falhaGeral }}</p>
    <EscolhaDeNota v-model="dados.nota" :erro="erros.nota" />
    <div class="ts-form__linha">
      <Campo v-slot="controle" rotulo="Nome" :erro="erros.nome">
        <input
          v-bind="controle"
          v-model="dados.nome"
          name="nome"
          type="text"
          autocomplete="name"
          :maxlength="NOME_MAXIMO"
        />
      </Campo>
      <Campo v-slot="controle" rotulo="E-mail (não é publicado)" :erro="erros.email">
        <input
          v-bind="controle"
          v-model="dados.email"
          name="email"
          type="email"
          autocomplete="email"
        />
      </Campo>
    </div>
    <Campo v-slot="controle" rotulo="Comentário (opcional)" :erro="erros.comentario">
      <textarea
        v-bind="controle"
        v-model="dados.comentario"
        name="comentario"
        rows="4"
        :maxlength="COMENTARIO_MAXIMO"
      />
    </Campo>
    <div class="ts-blog-isca" aria-hidden="true">
      <input v-model="isca" name="website" type="text" tabindex="-1" autocomplete="off" />
    </div>
    <p class="ts-form__nota">
      Seu nome e o comentário aparecem depois da moderação.
      <a class="ts-link" :href="hrefPrivacidade">Política de privacidade</a>
    </p>
    <Botao type="submit" variante="acao" :carregando="enviando">Enviar avaliação</Botao>
  </form>
</template>
