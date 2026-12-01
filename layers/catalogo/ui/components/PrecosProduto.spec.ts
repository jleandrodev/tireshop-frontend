import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { Dinheiro } from '#layers/shared'
import { umProduto } from '../../domain/__fabricas__/produto'
import { Preco } from '../../domain/preco'
import PrecosProduto from './PrecosProduto.vue'

// T-0420 · REQ-04-05, REQ-04-06 (RT46, A8): 12x e à vista lado a lado, e as formas de pagamento.

function texto(valor: string): string {
  return valor.replace(/\s+/g, ' ').trim()
}

async function montar(sobrescritas: Partial<{ preco: Preco; formas: boolean }> = {}) {
  const produto = umProduto()
  return mountSuspended(PrecosProduto, {
    props: {
      preco: sobrescritas.preco ?? produto.preco!,
      formasPagamento: sobrescritas.formas === false ? [] : produto.formasPagamento,
    },
  })
}

function semPromocao(): Preco {
  const dinheiro = (centavos: number) => {
    const resultado = Dinheiro.deCentavos(centavos)
    if (!resultado.ok) throw new Error('dinheiro de prova inválido')
    return resultado.valor
  }
  const resultado = Preco.de({
    parcelado: { total: dinheiro(52900), parcelas: 12, valorParcela: dinheiro(4408) },
    aVista: { valor: dinheiro(50255), descontoPercentual: 5 },
  })
  if (!resultado.ok) throw new Error('preço de prova inválido')
  return resultado.valor
}

describe('PrecosProduto', () => {
  test('mostra "R$ 529,00" com "em até 12x de R$ 44,08 sem juros"', async () => {
    const wrapper = await montar()

    const bloco = wrapper.findAll('.ts-compra__preco')[0]!
    expect(texto(bloco.get('strong').text())).toBe('R$ 529,00')
    expect(texto(bloco.get('span').text())).toBe('em até 12x de R$ 44,08 sem juros')
  })

  test('mostra "R$ 502,55" com "à vista, com 5% de desconto"', async () => {
    const wrapper = await montar()

    const bloco = wrapper.get('.ts-compra__preco--vista')
    expect(texto(bloco.get('strong').text())).toBe('R$ 502,55')
    expect(texto(bloco.get('span').text())).toContain('à vista, com 5% de desconto')
  })

  test('os dois valores usam a mesma classe de tamanho (ts-compra__preco strong)', async () => {
    const wrapper = await montar()

    expect(wrapper.findAll('.ts-compra__preco strong')).toHaveLength(2)
  })

  test('mostra "R$ 620,00" riscado, com "Preço anterior:" para leitor de tela', async () => {
    const wrapper = await montar()

    const anterior = wrapper.get('.ts-preco__de')
    expect(texto(anterior.text())).toBe('Preço anterior: R$ 620,00')
    expect(anterior.get('.ts-sr-only').text()).toBe('Preço anterior:')
  })

  test('sem preço anterior, não há preço riscado', async () => {
    const wrapper = await montar({ preco: semPromocao() })

    expect(wrapper.find('.ts-preco__de').exists()).toBe(false)
  })

  test('"Ver todas as formas de pagamento" é um details fechado, com 4 linhas na ordem recebida', async () => {
    const wrapper = await montar()

    const detalhes = wrapper.get('details.ts-compra__tabela')
    expect(detalhes.attributes('open')).toBeUndefined()
    expect(detalhes.get('summary').text()).toBe('Ver todas as formas de pagamento')
    const linhas = detalhes.findAll('tr')
    expect(linhas).toHaveLength(4)
    expect(linhas.map((linha) => linha.find('td').text())).toEqual([
      'À vista no Pix, boleto ou 1x no cartão',
      'Até 4x no cartão',
      'Até 10x no cartão',
      '12x no cartão',
    ])
  })

  test('a linha de 4 parcelas mostra "4x de R$ 128,28" e "(3% de desconto)"; a de 12, "12x de R$ 44,08" e "sem juros"', async () => {
    const wrapper = await montar()

    const linhas = wrapper.findAll('tr')
    expect(texto(linhas[1]!.text())).toContain('4x de R$ 128,28 (3% de desconto)')
    expect(texto(linhas[3]!.text())).toContain('12x de R$ 44,08 sem juros')
    expect(texto(linhas[0]!.text())).toContain('R$ 502,55 (5% de desconto)')
  })

  test('sem formas de pagamento, o details não existe', async () => {
    const wrapper = await montar({ formas: false })

    expect(wrapper.find('details').exists()).toBe(false)
  })

  test('nenhum valor exibido é diferente dos recebidos (o componente só formata)', async () => {
    const wrapper = await montar()

    const valores = [...texto(wrapper.text()).matchAll(/R\$ [\d.]+,\d{2}/g)].map((m) => m[0])
    const recebidos = new Set([
      'R$ 620,00',
      'R$ 529,00',
      'R$ 44,08',
      'R$ 502,55',
      'R$ 128,28',
      'R$ 52,37',
    ])
    expect(valores.length).toBeGreaterThan(0)
    for (const valor of valores) expect(recebidos).toContain(valor)
  })
})
