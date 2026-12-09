import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { rotas } from '#layers/shared'
import { Contato } from '../../domain/contato'
import { umaLoja, umaLojaDeNovoHamburgo } from '../../domain/__fabricas__/loja'
import LojaCabecalho from './LojaCabecalho.vue'

// T-1216 · REQ-12-09 (ADR 0009): o cabeçalho da página de loja mostra só o que é da loja, e um
// link para o site — o logo.

function texto(valor: string): string {
  return valor.replace(/\s+/g, ' ').trim()
}

async function montar(loja = umaLoja()) {
  return mountSuspended(LojaCabecalho, { props: { loja } })
}

describe('LojaCabecalho', () => {
  test('mostra o logo com o texto alternativo "TireShop Autocenter" e "Autocenter Curitiba"', async () => {
    const wrapper = await montar()

    expect(wrapper.find('.ts-lojahead__logo img').attributes('alt')).toBe('TireShop Autocenter')
    expect(texto(wrapper.find('.ts-lojahead__cidade').text())).toBe('Autocenter Curitiba')
  })

  test('o telefone é link para tel:; o WhatsApp mostra o número da loja', async () => {
    const wrapper = await montar()

    const contatos = wrapper.find('ul.ts-lojahead__contato')
    expect(contatos.attributes('aria-label')).toBe('Contatos da loja de Curitiba')
    const [telefone, whatsapp] = contatos.findAll('a')
    expect(texto(telefone!.text())).toBe('(41) 3333-1777')
    expect(telefone!.attributes('href')).toBe('tel:+554133331777')
    expect(texto(whatsapp!.text())).toBe('WhatsApp (41) 98481-6579')
    expect(whatsapp!.attributes('href')).toBe('https://wa.me/5541984816579')
  })

  test('"Agendar serviço" só com URL de agendamento (Novo Hamburgo sim, Curitiba não)', async () => {
    const novoHamburgo = await montar(umaLojaDeNovoHamburgo())
    const agendar = novoHamburgo.findAll('a').find((a) => a.text() === 'Agendar serviço')
    expect(agendar?.attributes('href')).toBe(
      'https://www.tireshop.com.br/Lojas/NovoHamburgo/Agendamento',
    )

    const curitiba = await montar()
    expect(curitiba.findAll('a').some((a) => a.text().includes('Agendar'))).toBe(false)
  })

  test('"Solicite orçamento" aponta para a página de orçamento da loja', async () => {
    const wrapper = await montar()

    const acoes = wrapper.find('nav[aria-label="Ações da loja"]')
    const orcamento = acoes.findAll('a').find((a) => a.text() === 'Solicite orçamento')
    expect(orcamento?.attributes('href')).toBe(
      'https://www.tireshop.com.br/Lojas/Curitiba/Orcamento',
    )
  })

  test('"Solicite orçamento" tem a classe que o CSS mantém visível no celular; "Agendar serviço", não', async () => {
    const wrapper = await montar(umaLojaDeNovoHamburgo())

    const acoes = wrapper.find('nav[aria-label="Ações da loja"]')
    const orcamento = acoes.findAll('a').find((a) => a.text() === 'Solicite orçamento')
    const agendar = acoes.findAll('a').find((a) => a.text() === 'Agendar serviço')
    expect(orcamento?.classes()).toContain('ts-lojahead__orcamento')
    expect(orcamento?.classes()).not.toContain('ts-lojahead__extra')
    expect(agendar?.classes()).toContain('ts-lojahead__extra')
  })

  test('o logo leva à Home e é o único link interno; não existe "Loja online"', async () => {
    const wrapper = await montar(umaLojaDeNovoHamburgo())

    const logo = wrapper.find('a.ts-lojahead__logo')
    expect(logo.attributes('href')).toBe(rotas.home())
    expect(logo.attributes('aria-label')).toBe('TireShop, ir para a loja online')
    const internos = wrapper
      .findAll('a')
      .map((a) => a.attributes('href') ?? '')
      .filter((href) => href.startsWith('/'))
    expect(internos).toEqual([rotas.home()])
    expect(wrapper.text()).not.toContain('Loja online')
  })

  test('nenhum botão usa o verde de ação', async () => {
    const wrapper = await montar(umaLojaDeNovoHamburgo())

    expect(wrapper.find('.ts-btn--acao').exists()).toBe(false)
  })

  test('Instagram com o nome acessível da loja; rede nula não aparece', async () => {
    const comRedes = await montar()
    expect(comRedes.find('a[aria-label="Instagram da TireShop Curitiba"]').attributes('href')).toBe(
      'https://www.instagram.com/tireshopcwb/',
    )

    const contato = Contato.criar({ telefone: '(41) 3333-1777', whatsapp: ['5541984816579'] })
    if (!contato.ok) throw new Error('contato de prova inválido')
    const semRedes = await montar(umaLoja({ contato: contato.valor }))
    expect(semRedes.find('a[aria-label^="Instagram"]').exists()).toBe(false)
    expect(semRedes.find('.ts-lojahead__redes').exists()).toBe(false)
  })
})
