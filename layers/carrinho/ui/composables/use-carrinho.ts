import { computed, inject, onMounted, type ComputedRef, type InjectionKey } from 'vue'
import { storeToRefs } from 'pinia'
import { itemDoProduto, podeComprar, type ProdutoResumo } from '#layers/catalogo'
import { comercio, useMedicao } from '#layers/shared'
import { adicionarAoCarrinho } from '../../application/adicionar-ao-carrinho'
import { alterarQuantidade } from '../../application/alterar-quantidade'
import { obterCarrinho } from '../../application/obter-carrinho'
import { removerDoCarrinho } from '../../application/remover-do-carrinho'
import type { Carrinho } from '../../domain/carrinho'
import type { CarrinhoRepository } from '../../domain/portas'
import { mensagemDoErro } from '../mensagem-do-erro'
import { useCarrinhoStore, type EstadoDoCarrinho } from '../stores/carrinho'

// T-0608 · REQ-06-08, REQ-06-12 (ADR 0002, ADR 0007): o `CarrinhoRepository` nasce num lugar só
// (app/plugins/13.carrinho.ts) e chega aqui por injeção. Este composable liga a store aos casos
// de uso e dá o `comprar` que card, página de produto e Comparar usam. A primeira leitura do
// carrinho acontece só no navegador, ao montar (REQ-06-14): o HTML do servidor nunca traz
// contagem, e só o primeiro componente a montar dispara a busca (estado `ocioso`).
export const SIMBOLO_CARRINHO_REPOSITORY: InjectionKey<CarrinhoRepository> =
  Symbol('carrinhoRepository')

export const AVISO_DE_REMOCAO = 'Pneu removido do carrinho.'

export function rotuloDoBotaoDoCarrinho(quantidade: number): string {
  if (quantidade === 0) return 'Carrinho, vazio'
  return `Carrinho, ${quantidade} pneu${quantidade === 1 ? '' : 's'}`
}

export function useCarrinho(): {
  carrinho: ComputedRef<Carrinho>
  estado: ComputedRef<EstadoDoCarrinho>
  erro: ComputedRef<string | undefined>
  atualizando: ComputedRef<boolean>
  quantidade: ComputedRef<number>
  rotuloDoBotao: ComputedRef<string>
  aberto: ComputedRef<boolean>
  aviso: ComputedRef<string>
  comprar: (produto: ProdutoResumo, quantidade?: number) => Promise<void>
  abrir: () => void
  fechar: () => void
  alterar: (produtoId: string, quantidade: number) => Promise<void>
  remover: (produtoId: string) => Promise<void>
  carregar: () => Promise<void>
  iniciarPagamento: () => void
  verCarrinho: () => void
} {
  const repositorio = inject(SIMBOLO_CARRINHO_REPOSITORY)
  if (!repositorio) {
    throw new Error(
      'useCarrinho: nenhum CarrinhoRepository foi fornecido (ver app/plugins/13.carrinho.ts)',
    )
  }

  const store = useCarrinhoStore()
  store.ligar({
    obter: () => obterCarrinho(repositorio),
    adicionar: (produto, quantidade) => adicionarAoCarrinho(repositorio, produto, quantidade),
    alterar: (produtoId, quantidade) => alterarQuantidade(repositorio, produtoId, quantidade),
    remover: (produtoId) => removerDoCarrinho(repositorio, produtoId),
  })
  const refs = storeToRefs(store)

  // T-1710 · REQ-17-03: os eventos do carrinho saem só depois de a API confirmar a mudança.
  const medidor = useMedicao()
  function medirItem(
    nome: 'add_to_cart' | 'remove_from_cart',
    produto: ProdutoResumo,
    quantidade: number,
  ): void {
    medidor.registrar({ nome, ecommerce: comercio([itemDoProduto(produto, quantidade)]) })
  }
  const itemDoCarrinho = (produtoId: string) =>
    store.carrinho.itens().find((item) => item.produto.id === produtoId)
  function medirCarrinho(nome: 'view_cart' | 'begin_checkout'): void {
    const itens = store.carrinho.itens()
    if (itens.length === 0) return
    const medidos = itens.map((item) => itemDoProduto(item.produto, item.quantidade))
    medidor.registrar({ nome, ecommerce: comercio(medidos) })
  }

  onMounted(() => {
    if (store.estado === 'ocioso') void store.carregar()
  })

  async function comprar(produto: ProdutoResumo, quantidade = 1): Promise<void> {
    if (!podeComprar(produto)) {
      store.abrir('')
      store.mostrarErro(mensagemDoErro({ tipo: 'ProdutoIndisponivel' }))
      return
    }
    const enviando = store.adicionar(produto, quantidade)
    store.abrir(`Adicionado: ${produto.nome}`)
    const resultado = await enviando
    if (!resultado.ok) {
      store.mostrarErro(mensagemDoErro(resultado.erro as Parameters<typeof mensagemDoErro>[0]))
      return
    }
    medirItem('add_to_cart', produto, quantidade)
  }

  async function remover(produtoId: string): Promise<void> {
    const removido = itemDoCarrinho(produtoId)
    const enviando = store.remover(produtoId)
    store.definirAviso(AVISO_DE_REMOCAO)
    const resultado = await enviando
    if (!resultado.ok) {
      store.mostrarErro(mensagemDoErro(resultado.erro as Parameters<typeof mensagemDoErro>[0]))
      return
    }
    if (removido) medirItem('remove_from_cart', removido.produto, removido.quantidade)
  }

  async function alterar(produtoId: string, quantidade: number): Promise<void> {
    const antes = itemDoCarrinho(produtoId)
    const resultado = await store.alterar(produtoId, quantidade)
    if (!resultado.ok) {
      store.mostrarErro(mensagemDoErro(resultado.erro as Parameters<typeof mensagemDoErro>[0]))
      return
    }
    const diferenca = antes ? quantidade - antes.quantidade : 0
    if (antes && diferenca !== 0) {
      const nome = diferenca > 0 ? 'add_to_cart' : 'remove_from_cart'
      medirItem(nome, antes.produto, Math.abs(diferenca))
    }
  }

  return {
    carrinho: computed(() => refs.carrinho.value),
    estado: computed(() => refs.estado.value),
    erro: computed(() => refs.erro.value),
    atualizando: computed(() => refs.atualizando.value),
    quantidade: computed(() => refs.quantidade.value),
    rotuloDoBotao: computed(() => rotuloDoBotaoDoCarrinho(refs.quantidade.value)),
    aberto: computed(() => refs.aberto.value),
    aviso: computed(() => refs.aviso.value),
    comprar,
    abrir: () => {
      store.abrir('')
      medirCarrinho('view_cart')
    },
    fechar: () => store.fechar(),
    alterar,
    remover,
    carregar: () => store.carregar(),
    iniciarPagamento: () => medirCarrinho('begin_checkout'),
    verCarrinho: () => medirCarrinho('view_cart'),
  }
}
