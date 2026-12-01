import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { Dinheiro, erroDeRede, falha, ok, type Result } from '#layers/shared'
import { Carrinho, type Totais } from '../../domain/carrinho'
import { umProdutoDeCarrinho } from '../../domain/__fabricas__/carrinho'
import type { ErroDeCarrinho } from '../../domain/portas'
import { useCarrinhoStore, type OperacoesDoCarrinho } from './carrinho'

// T-0607 · REQ-06-07, REQ-06-13, REQ-06-14 (ADR 0007): a store é um espelho otimista. Os casos de
// uso são falsos e controlados à mão (`adiada`), para o teste ver o estado ANTES de a porta
// responder.

function reais(centavos: number): Dinheiro {
  const resultado = Dinheiro.deCentavos(centavos)
  if (!resultado.ok) throw new Error('dinheiro de prova inválido')
  return resultado.valor
}

function umTotal(aVista: number, parcelado: number, quantidade: number): Totais {
  return {
    aVista: reais(aVista),
    parcelado: {
      total: reais(parcelado),
      parcelas: 12,
      valorParcela: reais(Math.round(parcelado / 12)),
    },
    quantidade,
  }
}

const produto = umProdutoDeCarrinho()

function carrinhoCom(quantidade: number, aVista = 50255 * quantidade): Carrinho {
  return Carrinho.de([{ produto, quantidade }], umTotal(aVista, 52900 * quantidade, quantidade))
}

type Resposta = Result<Carrinho, ErroDeCarrinho>

function adiada() {
  let resolver!: (valor: Resposta) => void
  const promessa = new Promise<Resposta>((r) => {
    resolver = r
  })
  return { promessa, resolver }
}

function operacoesFalsas(): OperacoesDoCarrinho & {
  [K in keyof OperacoesDoCarrinho]: ReturnType<typeof vi.fn>
} {
  return {
    obter: vi.fn(),
    adicionar: vi.fn(),
    alterar: vi.fn(),
    remover: vi.fn(),
  } as never
}

beforeEach(() => {
  setActivePinia(createPinia())
})

describe('useCarrinhoStore', () => {
  test('carregar() passa por carregando e termina com o carrinho da API', async () => {
    const store = useCarrinhoStore()
    const ops = operacoesFalsas()
    const resposta = adiada()
    ops.obter.mockReturnValue(resposta.promessa)
    store.ligar(ops)

    const carregando = store.carregar()
    expect(store.estado).toBe('carregando')
    resposta.resolver(ok(carrinhoCom(2)))
    await carregando

    expect(store.estado).toBe('sucesso')
    expect(store.quantidade).toBe(2)
  })

  test('falha ao carregar deixa o estado em erro, com a mensagem', async () => {
    const store = useCarrinhoStore()
    const ops = operacoesFalsas()
    ops.obter.mockResolvedValue(falha(erroDeRede('sem conexão')))
    store.ligar(ops)

    await store.carregar()

    expect(store.estado).toBe('erro')
    expect(store.erro).toBeTruthy()
  })

  test('adicionar mostra o item antes de a porta responder, com atualizando verdadeiro', async () => {
    const store = useCarrinhoStore()
    const ops = operacoesFalsas()
    const resposta = adiada()
    ops.adicionar.mockReturnValue(resposta.promessa)
    store.ligar(ops)

    const enviando = store.adicionar(produto)

    expect(store.quantidade).toBe(1)
    expect(store.carrinho.itens()[0]?.produto.id).toBe('3084')
    expect(store.atualizando).toBe(true)

    resposta.resolver(ok(carrinhoCom(1)))
    await enviando
  })

  test('quando a resposta chega, o carrinho passa a ser o da API e atualizando volta a falso', async () => {
    const store = useCarrinhoStore()
    const ops = operacoesFalsas()
    const daApi = carrinhoCom(1)
    ops.adicionar.mockResolvedValue(ok(daApi))
    store.ligar(ops)

    await store.adicionar(produto)

    expect(store.atualizando).toBe(false)
    expect(store.carrinho).toBe(daApi)
    expect(store.carrinho.totais()?.aVista.centavos).toBe(50255)
  })

  test('se a porta falha, o carrinho volta exatamente ao que era, e erro recebe a mensagem', async () => {
    const store = useCarrinhoStore()
    const ops = operacoesFalsas()
    const antes = carrinhoCom(2)
    ops.obter.mockResolvedValue(ok(antes))
    ops.alterar.mockResolvedValue(falha(erroDeRede('caiu')))
    store.ligar(ops)
    await store.carregar()

    await store.alterar('3084', 3)

    expect(store.carrinho).toBe(antes)
    expect(store.quantidade).toBe(2)
    expect(store.erro).toBe('Não foi possível atualizar o carrinho. Tente de novo.')
  })

  test('enquanto atualizando, os totais são os últimos confirmados, marcados como desatualizados', async () => {
    const store = useCarrinhoStore()
    const ops = operacoesFalsas()
    ops.obter.mockResolvedValue(ok(carrinhoCom(2)))
    const resposta = adiada()
    ops.alterar.mockReturnValue(resposta.promessa)
    store.ligar(ops)
    await store.carregar()

    const enviando = store.alterar('3084', 3)

    expect(store.quantidade).toBe(3)
    expect(store.carrinho.totais()?.aVista.centavos).toBe(100510)
    expect(store.totaisDesatualizados).toBe(true)

    resposta.resolver(ok(carrinhoCom(3)))
    await enviando
    expect(store.totaisDesatualizados).toBe(false)
  })

  test('duas alterações seguidas vão em ordem, e a primeira resposta não apaga a segunda', async () => {
    const store = useCarrinhoStore()
    const ops = operacoesFalsas()
    ops.obter.mockResolvedValue(ok(carrinhoCom(2)))
    const primeira = adiada()
    const segunda = adiada()
    ops.alterar.mockReturnValueOnce(primeira.promessa).mockReturnValueOnce(segunda.promessa)
    store.ligar(ops)
    await store.carregar()

    const a = store.alterar('3084', 3)
    const b = store.alterar('3084', 4)
    expect(store.quantidade).toBe(4)

    primeira.resolver(ok(carrinhoCom(3)))
    await a
    expect(store.quantidade).toBe(4)
    expect(ops.alterar.mock.calls).toEqual([
      ['3084', 3],
      ['3084', 4],
    ])

    segunda.resolver(ok(carrinhoCom(4)))
    await b
    expect(store.quantidade).toBe(4)
    expect(store.atualizando).toBe(false)
  })

  test('uma operação recusada pelo domínio (quantidade 9) não muda o estado nem chama a porta', async () => {
    const store = useCarrinhoStore()
    const ops = operacoesFalsas()
    const antes = carrinhoCom(2)
    ops.obter.mockResolvedValue(ok(antes))
    store.ligar(ops)
    await store.carregar()

    const resultado = await store.alterar('3084', 9)

    expect(resultado.ok).toBe(false)
    expect(store.carrinho).toBe(antes)
    expect(store.atualizando).toBe(false)
    expect(store.erro).toBeUndefined()
    expect(ops.alterar).not.toHaveBeenCalled()
  })

  test('a store não lê nem escreve localStorage e sessionStorage', async () => {
    const espioes = [vi.spyOn(Storage.prototype, 'getItem'), vi.spyOn(Storage.prototype, 'setItem')]
    const store = useCarrinhoStore()
    const ops = operacoesFalsas()
    ops.obter.mockResolvedValue(ok(carrinhoCom(1)))
    ops.adicionar.mockResolvedValue(ok(carrinhoCom(2)))
    store.ligar(ops)

    await store.carregar()
    await store.adicionar(produto)

    for (const espiao of espioes) {
      expect(espiao).not.toHaveBeenCalled()
      espiao.mockRestore()
    }
  })
})
