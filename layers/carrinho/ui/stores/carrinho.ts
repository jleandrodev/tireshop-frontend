import { defineStore } from 'pinia'
import { computed, markRaw, ref, shallowRef } from 'vue'
import type { ProdutoResumo } from '#layers/catalogo'
import type { Result } from '#layers/shared'
import { Carrinho } from '../../domain/carrinho'
import type { ItemNaoEncontrado, ProdutoIndisponivel, QuantidadeInvalida } from '../../domain/erros'
import type { ErroDeCarrinho } from '../../domain/portas'
import { mensagemDoErro } from '../mensagem-do-erro'

// T-0607 · REQ-06-07, REQ-06-13, REQ-06-14 (ADR 0007): a store guarda só estado de cliente — o
// carrinho espelhado, `estado`, `atualizando` e `erro`. Quem fala com a API são os casos de uso,
// que chegam por `ligar()` (o `useCarrinho`, T-0608, liga os de verdade; o teste liga falsos).
//
// Espelho otimista: cada intenção é aplicada na hora com o próprio agregado (`Carrinho.adicionar`,
// `alterarQuantidade`, `remover`), entra numa fila e é enviada em ordem. O carrinho mostrado é
// sempre "o último confirmado pela API + as intenções ainda no ar". Assim a resposta da primeira
// alteração não apaga o efeito otimista da segunda, e uma recusa só desfaz a intenção recusada.
// Os totais em dinheiro nunca são somados aqui: o agregado carrega os últimos da API, e
// `totaisDesatualizados` avisa a tela enquanto há intenção no ar.

export type OperacoesDoCarrinho = {
  obter: () => Promise<Result<Carrinho, ErroDeCarrinho>>
  adicionar: (
    produto: ProdutoResumo,
    quantidade: number,
  ) => Promise<Result<Carrinho, ErroDeCarrinho | QuantidadeInvalida | ProdutoIndisponivel>>
  alterar: (
    produtoId: string,
    quantidade: number,
  ) => Promise<Result<Carrinho, ErroDeCarrinho | QuantidadeInvalida>>
  remover: (produtoId: string) => Promise<Result<Carrinho, ErroDeCarrinho>>
}

export type EstadoDoCarrinho = 'ocioso' | 'carregando' | 'sucesso' | 'erro'

type ErroLocal = QuantidadeInvalida | ItemNaoEncontrado | ProdutoIndisponivel
type Intencao = {
  aplicar: (carrinho: Carrinho) => Result<Carrinho, ErroLocal>
  enviar: (operacoes: OperacoesDoCarrinho) => Promise<Result<Carrinho, unknown>>
}

export const useCarrinhoStore = defineStore('carrinho', () => {
  const confirmado = shallowRef<Carrinho>(markRaw(Carrinho.vazio()))
  const pendentes = shallowRef<readonly Intencao[]>([])
  const estado = ref<EstadoDoCarrinho>('ocioso')
  const erro = ref<string>()
  // T-0608: abrir/fechar o minicart e o aviso também são estado de cliente que atravessa
  // componentes (o botão do cabeçalho, o card que comprou, o próprio minicart).
  const aberto = ref(false)
  const aviso = ref('')
  let operacoes: OperacoesDoCarrinho | undefined
  let fila: Promise<void> = Promise.resolve()

  // O carrinho que a tela vê: o confirmado com as intenções no ar reaplicadas, em ordem. Uma
  // intenção que já não cabe (ex.: o item sumiu na resposta) é ignorada no espelho.
  const carrinho = computed<Carrinho>(() => {
    let atual = confirmado.value
    for (const intencao of pendentes.value) {
      const resultado = intencao.aplicar(atual)
      if (resultado.ok) atual = markRaw(resultado.valor)
    }
    return atual
  })
  const atualizando = computed(() => pendentes.value.length > 0)
  const totaisDesatualizados = atualizando
  const quantidade = computed(() => carrinho.value.quantidadeTotal())

  function exigirOperacoes(): OperacoesDoCarrinho {
    if (!operacoes) throw new Error('useCarrinhoStore: chame ligar() com os casos de uso antes')
    return operacoes
  }

  function ligar(novas: OperacoesDoCarrinho): void {
    operacoes = novas
  }

  async function carregar(): Promise<void> {
    const ops = exigirOperacoes()
    estado.value = 'carregando'
    const resultado = await ops.obter()
    if (resultado.ok) {
      confirmado.value = markRaw(resultado.valor)
      estado.value = 'sucesso'
      erro.value = undefined
    } else {
      estado.value = 'erro'
      erro.value = mensagemDoErro(resultado.erro)
    }
  }

  // Aplica na hora, enfileira o envio e devolve o resultado da API (ou a recusa local, sem chamar
  // a porta). `erro` só muda por causa desta intenção.
  function executar(intencao: Intencao): Promise<Result<Carrinho, unknown>> {
    const local = intencao.aplicar(carrinho.value)
    if (!local.ok) return Promise.resolve(local)
    const ops = exigirOperacoes()
    erro.value = undefined
    pendentes.value = [...pendentes.value, intencao]

    const resposta = fila.then(async () => {
      const resultado = await intencao.enviar(ops)
      pendentes.value = pendentes.value.filter((item) => item !== intencao)
      if (resultado.ok) {
        confirmado.value = markRaw(resultado.valor)
        if (estado.value !== 'sucesso') estado.value = 'sucesso'
      } else {
        erro.value = mensagemDoErro(resultado.erro as ErroDeCarrinho)
      }
      return resultado
    })
    fila = resposta.then(() => undefined)
    return resposta
  }

  function abrir(novoAviso = ''): void {
    aviso.value = novoAviso
    aberto.value = true
  }

  function fechar(): void {
    aberto.value = false
  }

  function mostrarErro(mensagem: string): void {
    aviso.value = ''
    erro.value = mensagem
  }

  function definirAviso(texto: string): void {
    aviso.value = texto
  }

  function adicionar(
    produto: ProdutoResumo,
    quantidadePedida = 1,
  ): Promise<Result<Carrinho, unknown>> {
    return executar({
      aplicar: (atual) => atual.adicionar(produto, quantidadePedida),
      enviar: (ops) => ops.adicionar(produto, quantidadePedida),
    })
  }

  function alterar(produtoId: string, novaQuantidade: number): Promise<Result<Carrinho, unknown>> {
    return executar({
      aplicar: (atual) => atual.alterarQuantidade(produtoId, novaQuantidade),
      enviar: (ops) => ops.alterar(produtoId, novaQuantidade),
    })
  }

  function remover(produtoId: string): Promise<Result<Carrinho, unknown>> {
    return executar({
      aplicar: (atual) => atual.remover(produtoId),
      enviar: (ops) => ops.remover(produtoId),
    })
  }

  return {
    carrinho,
    estado,
    erro,
    atualizando,
    totaisDesatualizados,
    quantidade,
    aberto,
    aviso,
    abrir,
    fechar,
    mostrarErro,
    definirAviso,
    ligar,
    carregar,
    adicionar,
    alterar,
    remover,
  }
})
