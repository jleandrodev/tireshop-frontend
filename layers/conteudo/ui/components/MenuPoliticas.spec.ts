import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { erroDeRede } from '#layers/shared'
import { umaNavegacao } from '../../domain/__fabricas__/navegacao'
import { osResumosDePoliticas } from '../../domain/__fabricas__/politica'
import { menuDePoliticas, type ResumoDePolitica } from '../../domain/menu-de-politicas'
import MenuPoliticas from './MenuPoliticas.vue'

// T-1010 · REQ-10-02, REQ-10-03: a lista fixa e o acordeão do celular, com o mesmo item marcado.

function texto(valor: string): string {
  return valor.replace(/\s+/g, ' ').trim()
}

function montar(
  props: Partial<InstanceType<typeof MenuPoliticas>['$props']> = {},
  resumos: ResumoDePolitica[] = osResumosDePoliticas(),
) {
  return mountSuspended(MenuPoliticas, {
    props: {
      itens: menuDePoliticas(resumos, 'trocas-e-devolucoes'),
      contato: umaNavegacao().contato,
      ...props,
    },
  })
}

describe('MenuPoliticas', () => {
  test('renderiza um aside com aria-label "Políticas e ajuda"', async () => {
    const wrapper = await montar()

    expect(wrapper.get('aside').attributes('aria-label')).toBe('Políticas e ajuda')
  })

  test('a lista fixa tem 8 links, cada um com ícone e rótulo, apontando para rotas.politica(slug)', async () => {
    const wrapper = await montar()

    const links = wrapper.findAll('.ts-politicas-nav__fixo .ts-politicas-nav__lista a')
    expect(links).toHaveLength(8)
    expect(links[0]!.attributes('href')).toBe('/ajuda/prazo-de-entrega')
    expect(texto(links[0]!.text())).toBe('Prazo de Entrega')
    expect(links[0]!.get('svg use').attributes('href')).toBe('#i-truck')
    expect(links.at(-1)!.attributes('href')).toBe('/ajuda/perguntas-frequentes')
  })

  test('com trocas-e-devolucoes ativo, só "Trocas e Devoluções" tem aria-current="page" na lista fixa', async () => {
    const wrapper = await montar()

    const ativos = wrapper.findAll('.ts-politicas-nav__fixo a[aria-current="page"]')
    expect(ativos.map((link) => texto(link.text()))).toEqual(['Trocas e Devoluções'])
  })

  test('o acordeão é um details fechado, com o summary "Todas as políticas" e os mesmos 8 links', async () => {
    const wrapper = await montar()

    const details = wrapper.get('details.ts-politicas-nav__movel')
    expect(details.attributes('open')).toBeUndefined()
    expect(texto(details.get('summary').text())).toBe('Todas as políticas')
    const links = details.findAll('a')
    expect(links.map((link) => link.attributes('href'))).toEqual(
      osResumosDePoliticas().map((resumo) => `/ajuda/${resumo.slug}`),
    )
    expect(details.findAll('a[aria-current="page"]').map((link) => texto(link.text()))).toEqual([
      'Trocas e Devoluções',
    ])
  })

  test('o rodapé do menu mostra o horário de atendimento e o WhatsApp "(41) 3317-2251", fora do verde de ação', async () => {
    const wrapper = await montar()

    const rodape = wrapper.get('.ts-politicas-nav__rodape')
    expect(rodape.text()).toContain('Segunda a sexta, das 8h às 17h45')
    const whatsapp = rodape.get('a')
    expect(texto(whatsapp.text())).toBe('(41) 3317-2251')
    expect(whatsapp.attributes('href')).toBe('https://wa.me/554133172251')
    expect(whatsapp.classes()).toContain('ts-btn--whatsapp')
    expect(whatsapp.classes()).not.toContain('ts-btn--acao')
  })

  test('ícone desconhecido não quebra o item: usa o ícone padrão file-text', async () => {
    const wrapper = await montar({}, [
      { slug: 'nova', rotuloMenu: 'Nova política', icone: 'icone-que-nao-existe' },
    ])

    const link = wrapper.get('.ts-politicas-nav__fixo a')
    expect(texto(link.text())).toBe('Nova política')
    expect(link.get('svg use').attributes('href')).toBe('#i-file-text')
  })

  test('no estado de erro, mostra o EstadoDeErro no lugar da lista e emite tentar', async () => {
    const wrapper = await montar({ estado: 'erro', erro: erroDeRede('falhou'), itens: [] })

    expect(wrapper.find('.ts-politicas-nav__lista').exists()).toBe(false)
    expect(wrapper.find('.ts-estado-erro').exists()).toBe(true)
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('tentar')).toHaveLength(1)
  })

  test('no estado carregando, mostra 8 linhas de esqueleto', async () => {
    const wrapper = await montar({ estado: 'carregando', itens: [] })

    expect(wrapper.findAll('.ts-esqueleto')).toHaveLength(8)
    expect(wrapper.find('.ts-politicas-nav__lista').exists()).toBe(false)
  })
})
