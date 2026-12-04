import { nextTick, ref } from 'vue'
import type { ErroDoKernel, Result } from '#layers/shared'

// T-1439..T-1442 · REQ-14-09, REQ-14-12 (RNF-02, ADR 0010): o envio de um formulário da conta —
// o erro de cada campo ao lado dele, o foco no primeiro recusado, a falha geral anunciada e nenhum
// envio dobrado.
export function useEnvio() {
  const enviando = ref(false)
  const erros = ref<Record<string, string>>({})
  const falhaGeral = ref('')

  function limpar(): void {
    erros.value = {}
    falhaGeral.value = ''
  }

  async function enviar<T>(
    acao: () => Promise<Result<T, ErroDoKernel>>,
    formulario?: EventTarget | null,
  ): Promise<T | undefined> {
    if (enviando.value) return undefined
    limpar()
    enviando.value = true
    try {
      const resultado = await acao()
      if (resultado.ok) return resultado.valor
      const erro = resultado.erro
      if (erro.tipo === 'ErroDeValidacao') {
        erros.value = Object.fromEntries(erro.campos.map((c) => [c.campo, c.mensagem]))
      } else if (erro.tipo === 'NaoAutorizado') {
        falhaGeral.value = erro.mensagem
      } else {
        falhaGeral.value = 'Não deu para concluir agora. Confira a conexão e tente de novo.'
      }
    } finally {
      enviando.value = false
    }
    await nextTick()
    if (formulario instanceof HTMLElement) {
      formulario.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
    }
    return undefined
  }

  return { enviando, erros, falhaGeral, enviar, limpar }
}
