import { afterEach, describe, expect, test, vi } from 'vitest'
import { CHAVE_DA_COMPARACAO, criarComparacaoSessionStore } from './comparacao-session-store'

// T-0808 · REQ-08-02: a escolha do Comparar na sessão do navegador.

function umArmazenamento(): Storage {
  const dados = new Map<string, string>()
  return {
    get length() {
      return dados.size
    },
    clear: () => dados.clear(),
    getItem: (chave) => dados.get(chave) ?? null,
    key: (indice) => [...dados.keys()][indice] ?? null,
    removeItem: (chave) => {
      dados.delete(chave)
    },
    setItem: (chave, valor) => {
      dados.set(chave, valor)
    },
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('criarComparacaoSessionStore', () => {
  test("gravar(['3084','4223']) e ler() devolvem os mesmos códigos, na ordem", () => {
    const sessao = umArmazenamento()
    const store = criarComparacaoSessionStore(() => sessao)

    store.gravar(['3084', '4223'])

    expect(store.ler()).toEqual(['3084', '4223'])
  })

  test('ler() sem nada gravado devolve lista vazia', () => {
    const store = criarComparacaoSessionStore(() => umArmazenamento())

    expect(store.ler()).toEqual([])
  })

  test.each([['não é json'], ['{"ids":["3084"]}'], ['[3084, 4223]'], ['"3084"']])(
    'conteúdo corrompido (%s) devolve lista vazia, sem lançar',
    (conteudo) => {
      const sessao = umArmazenamento()
      sessao.setItem(CHAVE_DA_COMPARACAO, conteudo)

      expect(criarComparacaoSessionStore(() => sessao).ler()).toEqual([])
    },
  )

  test('no servidor (sem sessionStorage), ler() devolve lista vazia e gravar não faz nada', () => {
    expect(typeof sessionStorage).toBe('undefined')
    const store = criarComparacaoSessionStore()

    expect(() => store.gravar(['3084'])).not.toThrow()
    expect(store.ler()).toEqual([])
  })

  test('sessionStorage bloqueado (lança ao acessar) não derruba: devolve lista vazia', () => {
    const bloqueado = () => {
      throw new DOMException('acesso negado', 'SecurityError')
    }
    const store = criarComparacaoSessionStore(bloqueado)

    expect(() => store.gravar(['3084'])).not.toThrow()
    expect(store.ler()).toEqual([])
  })

  test('só códigos de produto são gravados, sob a chave ts-comparar; nada vai para localStorage', () => {
    const sessao = umArmazenamento()
    const local = umArmazenamento()
    vi.stubGlobal('sessionStorage', sessao)
    vi.stubGlobal('localStorage', local)

    criarComparacaoSessionStore().gravar(['3084', '4223'])

    expect(CHAVE_DA_COMPARACAO).toBe('ts-comparar')
    expect(sessao.length).toBe(1)
    expect(sessao.getItem('ts-comparar')).toBe('["3084","4223"]')
    expect(local.length).toBe(0)
  })
})
