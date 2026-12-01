import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { rotas } from '#layers/shared'
import { linhasIguais, melhorPorLinha } from '../../domain/analise-da-comparacao'
import { osProdutosDaComparacao, um3084ParaComparar } from '../../domain/__fabricas__/comparacao'
import { umProdutoSemEstoque } from '../../domain/__fabricas__/produto'
import { linhasDaComparacao } from '../../domain/linhas-da-comparacao'
import type { Produto } from '../../domain/produto'
import TabelaComparativa from './TabelaComparativa.vue'

// T-0812 · REQ-08-06, REQ-08-07, REQ-08-08, REQ-08-09, REQ-08-11, REQ-08-12: a tabela recebe
// linhas, melhores e iguais prontos (calculados aqui no teste pelas funções do domínio, como o
// `useComparacao` faz) e só renderiza.

function sem(texto: string): string {
  return texto.replace(/\s+/g, ' ').trim()
}

function montar(produtos: readonly Produto[] = osProdutosDaComparacao()) {
  const linhas = linhasDaComparacao(produtos)
  return mountSuspended(TabelaComparativa, {
    props: {
      produtos,
      linhas,
      melhores: melhorPorLinha(linhas),
      iguais: linhasIguais(linhas),
    },
  })
}

describe('TabelaComparativa', () => {
  test('tem caption, um th scope="col" por pneu e um th scope="row" por linha', async () => {
    const wrapper = await montar()

    expect(wrapper.find('caption').text()).toBe('Comparação de pneus lado a lado')
    expect(wrapper.findAll('thead th[scope="col"]')).toHaveLength(4)
    // 15 linhas de valor + a etiqueta do INMETRO + as ações.
    expect(wrapper.findAll('tbody th[scope="row"]')).toHaveLength(17)
  })

  test('o th de cada pneu tem foto, marca, nome com link para rotas.produto e "Remover"', async () => {
    const wrapper = await montar()

    const coluna = wrapper.findAll('thead th.ts-comp__col')[0]!
    expect(coluna.find('img').attributes()).toMatchObject({
      width: '320',
      height: '284',
      alt: '',
      loading: 'lazy',
    })
    expect(coluna.find('.ts-comp__marca').text()).toBe('Hankook')
    const nome = coluna.find('a.ts-comp__nome')
    expect(nome.text()).toContain('Hankook Ventus Prime 2 K115')
    expect(nome.attributes('href')).toBe(rotas.produto(osProdutosDaComparacao()[0]!))
    expect(coluna.find('button').text()).toBe('Remover')
  })

  test('"Remover" emite remover com o código e tem aria-label com o nome do pneu', async () => {
    const wrapper = await montar()

    const remover = wrapper.findAll('thead button')[1]!
    expect(remover.attributes('aria-label')).toBe(
      'Remover Pneu Bridgestone Turanza T005 225/45 R17 91W da comparação',
    )
    await remover.trigger('click')

    expect(wrapper.emitted('remover')).toEqual([['3026']])
  })

  test('as células mostram texto e detalhe da linha', async () => {
    const wrapper = await montar()

    const parcelado = wrapper.find('tr[data-linha="parcelado"] td[data-id="3084"]')
    expect(sem(parcelado.text())).toMatch(/^12x de R\$ 44,08 sem juros/)
    expect(sem(parcelado.find('span').text())).toBe('Total R$ 529,00')
    expect(sem(wrapper.find('tr[data-linha="desenho"] td[data-id="3026"]').text())).toBe('—')
  })

  test('a célula de melhor valor leva a classe de realce e "melhor valor" para leitor de tela; a legenda aparece', async () => {
    const wrapper = await montar()

    const realcadas = wrapper.findAll('td.ts-comp__melhor')
    const pares = realcadas.map(
      (td) => `${td.element.parentElement!.getAttribute('data-linha')}:${td.attributes('data-id')}`,
    )
    expect(pares).toEqual([
      'precoAVista:4223',
      'indiceVelocidade:3026',
      'indiceVelocidade:4223',
      'treadwear:3026',
      'nota:3084',
    ])
    expect(realcadas[0]!.find('.ts-sr-only').text()).toBe('melhor valor')
    expect(
      wrapper.find('tr[data-linha="precoAVista"] td[data-id="3084"] .ts-sr-only').exists(),
    ).toBe(false)
    expect(sem(wrapper.find('.ts-comparar__legenda').text())).toBe('Melhor valor da linha')
  })

  test('com "Só as diferenças" ligada, as linhas iguais não são renderizadas; INMETRO e ações continuam', async () => {
    const wrapper = await montar()
    expect(wrapper.findAll('tbody tr')).toHaveLength(17)

    await wrapper.find('.ts-comparar__dif input').setValue(true)

    const linhas = wrapper.findAll('tbody tr').map((tr) => tr.attributes('data-linha'))
    expect(linhas).toEqual([
      'precoAVista',
      'parcelado',
      'indiceVelocidade',
      'treadwear',
      'tracao',
      'temperatura',
      'desenho',
      'nota',
      'inmetro',
      'acoes',
    ])
  })

  test('a etiqueta do INMETRO é uma imagem com alt, width, height e lazy, dentro de um link para #inmetro; sem etiqueta, "—"', async () => {
    const produtos = [um3084ParaComparar(), umProdutoSemEstoque({ inmetro: undefined })]
    const wrapper = await montar(produtos)

    const celulas = wrapper.findAll('tr[data-linha="inmetro"] td')
    const link = celulas[0]!.find('a')
    expect(link.attributes('href')).toBe(`${rotas.produto(produtos[0]!)}#inmetro`)
    expect(link.find('img').attributes()).toMatchObject({
      alt: `Etiqueta do INMETRO do ${produtos[0]!.nome}`,
      width: '600',
      height: '449',
      loading: 'lazy',
    })
    expect(celulas[1]!.text()).toBe('—')
  })

  test('cada coluna termina com "Ver produto" (link) e "Comprar" (emite comprar, aria-label com o nome)', async () => {
    const wrapper = await montar()

    const acoes = wrapper.findAll('tr[data-linha="acoes"] td')
    expect(acoes).toHaveLength(3)
    const ver = acoes[2]!.find('a')
    expect(ver.text()).toBe('Ver produto')
    expect(ver.classes()).toContain('ts-btn--outline')
    expect(ver.attributes('href')).toBe(rotas.produto(osProdutosDaComparacao()[2]!))
    const comprar = acoes[2]!.find('button')
    expect(comprar.text()).toBe('Comprar')
    expect(comprar.classes()).toContain('ts-btn--acao')
    expect(comprar.attributes('aria-label')).toBe('Comprar Pneu Firestone F-700+ 225/45 R17 91W')

    await comprar.trigger('click')
    expect(wrapper.emitted('comprar')).toEqual([['4223']])
  })

  test('pneu sem estoque: sem Comprar, com "Avise-me" levando ao produto; "—" no preço', async () => {
    const semEstoque = umProdutoSemEstoque()
    const wrapper = await montar([um3084ParaComparar(), semEstoque])

    const acoes = wrapper.findAll('tr[data-linha="acoes"] td')[1]!
    expect(acoes.find('button').exists()).toBe(false)
    const aviseMe = acoes.findAll('a')[1]!
    expect(aviseMe.text()).toBe('Avise-me')
    expect(aviseMe.attributes('href')).toBe(rotas.produto(semEstoque))
    expect(sem(wrapper.find('tr[data-linha="precoAVista"] td[data-id="4360"]').text())).toBe('—')
  })

  test('o bloco que rola é focável e tem rótulo', async () => {
    const wrapper = await montar()

    const rolagem = wrapper.find('.ts-comparar__rolagem')
    expect(rolagem.attributes('tabindex')).toBe('0')
    expect(rolagem.attributes('role')).toBe('region')
    expect(rolagem.attributes('aria-labelledby')).toBe('t-tabela')
    expect(wrapper.find('#t-tabela').text()).toBe('2. Compare')
  })
})
