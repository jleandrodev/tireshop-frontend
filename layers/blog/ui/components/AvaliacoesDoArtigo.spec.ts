import { mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { criarMedidorFalso, erroDeRede, SIMBOLO_MEDIDOR } from '#layers/shared'
import { criarAvaliacoesDoArtigoGatewayFalso } from '../../application/__falsos__/blog-falso'
import { umaAvaliacaoDoArtigo, umasAvaliacoes } from '../../domain/__fabricas__/blog'
import { SIMBOLO_AVALIACOES_DO_ARTIGO } from '../composables/use-blog'
import AvaliacoesDoArtigo from './AvaliacoesDoArtigo.vue'

// T-1618 · REQ-16-05
type Gateway = ReturnType<typeof criarAvaliacoesDoArtigoGatewayFalso>

function montar(
  props: Partial<InstanceType<typeof AvaliacoesDoArtigo>['$props']> = {},
  gateway: Gateway = criarAvaliacoesDoArtigoGatewayFalso(),
) {
  const primeira = umasAvaliacoes()
  return mountSuspended(AvaliacoesDoArtigo, {
    props: {
      slug: 'quando-trocar-o-pneu',
      hrefPrivacidade: '/ajuda/privacidade',
      estado: 'sucesso',
      primeira,
      itens: primeira.itens,
      restantes: 0,
      ...props,
    },
    global: { provide: { [SIMBOLO_AVALIACOES_DO_ARTIGO as unknown as string]: gateway } },
  })
}

async function preencher(wrapper: VueWrapper): Promise<void> {
  await wrapper.findAll('input[type="radio"]')[4]!.setValue()
  await wrapper.get('input[name="nome"]').setValue('Marina')
  await wrapper.get('input[name="email"]').setValue('marina@exemplo.com.br')
}

afterEach(() => vi.restoreAllMocks())

/** T-1802: o formulário só aceita envio 3 s depois de aberto; `espera` avança o relógio. */
async function enviar(wrapper: VueWrapper, espera = 4000): Promise<void> {
  const agora = Date.now()
  vi.spyOn(Date, 'now').mockReturnValue(agora + espera)
  await wrapper.get('form').trigger('submit')
  await flushPromises()
}

describe('AvaliacoesDoArtigo', () => {
  test('mostra a média, a contagem e o comentário como texto', async () => {
    const itens = [umaAvaliacaoDoArtigo({ comentario: '<b>negrito</b>' })]
    const wrapper = await montar({ primeira: umasAvaliacoes({ itens }), itens })

    expect(wrapper.get('.ts-blog-avaliacoes__media').text()).toContain('4,5')
    expect(wrapper.text()).toContain('2 avaliações')
    expect(wrapper.get('.ts-avaliacao__texto').text()).toBe('<b>negrito</b>')
    expect(wrapper.find('.ts-blog-avaliacoes__exemplo').exists()).toBe(false)
  })

  test('avisa quando as avaliações são de exemplo', async () => {
    const wrapper = await montar({ primeira: umasAvaliacoes({ ilustrativo: true }) })

    expect(wrapper.text()).toContain('Avaliações de exemplo')
  })

  test('vazio convida; erro oferece tentar de novo; o formulário fica nos dois', async () => {
    const vazio = await montar({ estado: 'vazio', primeira: null, itens: [] })
    const erro = await montar({ estado: 'erro', primeira: null, itens: [] })

    expect(vazio.text()).toContain('Seja o primeiro')
    expect(vazio.find('form').exists()).toBe(true)
    await erro.get('[role="alert"] button').trigger('click')
    expect(erro.emitted('tentar')).toHaveLength(1)
    expect(erro.find('form').exists()).toBe(true)
  })

  test('"Ver mais" diz quantas restam e avisa a falha sem sumir com a lista', async () => {
    const wrapper = await montar({ restantes: 3, erroAoCarregarMais: true })
    const botao = wrapper.get('.ts-avaliacoes__acoes button')

    expect(botao.text()).toBe('Ver mais avaliações (restam 3)')
    await botao.trigger('click')
    expect(wrapper.emitted('mais')).toHaveLength(1)
    expect(wrapper.findAll('.ts-avaliacao')).toHaveLength(1)
  })

  test('sem nota, aponta o campo e não envia', async () => {
    const gateway = criarAvaliacoesDoArtigoGatewayFalso()
    const wrapper = await montar({}, gateway)

    await enviar(wrapper)

    expect(gateway.chamadas).toEqual([])
    expect(wrapper.text()).toContain('Escolha uma nota de 1 a 5 estrelas.')
  })

  test('enviado, avisa da moderação e não grava nada no navegador', async () => {
    const gateway = criarAvaliacoesDoArtigoGatewayFalso()
    const wrapper = await montar({}, gateway)
    const antes = [localStorage.length, sessionStorage.length]

    await preencher(wrapper)
    await enviar(wrapper)

    expect(gateway.chamadas).toHaveLength(1)
    expect(wrapper.get('[role="status"]').text()).toContain('Recebemos a sua avaliação')
    expect([localStorage.length, sessionStorage.length]).toEqual(antes)
  })

  test('falha de envio mantém o que foi digitado', async () => {
    const gateway = criarAvaliacoesDoArtigoGatewayFalso()
    gateway.programarFalha('enviar', erroDeRede('caiu'))
    const wrapper = await montar({}, gateway)

    await preencher(wrapper)
    await enviar(wrapper)

    expect(wrapper.get('.ts-form__falha').text()).toContain('Não deu para enviar')
    expect((wrapper.get('input[name="nome"]').element as HTMLInputElement).value).toBe('Marina')
  })

  test('o campo-isca fica fora da tela, do teclado e dos leitores de tela', async () => {
    const wrapper = await montar()
    const isca = wrapper.get('input[name="website"]')

    expect(isca.attributes('tabindex')).toBe('-1')
    expect(isca.element.closest('[aria-hidden="true"]')).not.toBeNull()
    expect(isca.element.closest('.ts-blog-isca')).not.toBeNull()
  })

  test('o envio leva o campo-isca vazio e a hora em que o formulário abriu', async () => {
    const gateway = criarAvaliacoesDoArtigoGatewayFalso()
    const wrapper = await montar({}, gateway)

    await preencher(wrapper)
    await enviar(wrapper)

    expect(gateway.chamadas[0]!.argumentos[1]).toMatchObject({
      website: '',
      renderizadoEm: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
    })
  })

  test('com menos de 3 segundos, avisa para esperar e não envia', async () => {
    const gateway = criarAvaliacoesDoArtigoGatewayFalso()
    const wrapper = await montar({}, gateway)

    await preencher(wrapper)
    await enviar(wrapper, 500)

    expect(gateway.chamadas).toEqual([])
    expect(wrapper.get('.ts-form__falha').text()).toContain('espere alguns segundos')
    expect((wrapper.get('input[name="nome"]').element as HTMLInputElement).value).toBe('Marina')
  })

  test('comentário com link é apontado no campo e não é enviado', async () => {
    const gateway = criarAvaliacoesDoArtigoGatewayFalso()
    const wrapper = await montar({}, gateway)

    await preencher(wrapper)
    await wrapper.get('textarea[name="comentario"]').setValue('veja www.exemplo.com')
    await enviar(wrapper)

    expect(gateway.chamadas).toEqual([])
    expect(wrapper.text()).toContain('Não é possível enviar links no comentário.')
  })

  test('o campo-isca preenchido não sai do navegador', async () => {
    const gateway = criarAvaliacoesDoArtigoGatewayFalso()
    const wrapper = await montar({}, gateway)

    await preencher(wrapper)
    await wrapper.get('input[name="website"]').setValue('http://robo.example')
    await enviar(wrapper)

    expect(gateway.chamadas).toEqual([])
    expect(wrapper.find('[role="status"]').exists()).toBe(true)
  })
})

// T-1713 · REQ-17-03, REQ-17-04
describe('AvaliacoesDoArtigo: medição', () => {
  test('a avaliação aceita é medida só com o artigo e a nota', async () => {
    const medidor = criarMedidorFalso()
    const primeira = umasAvaliacoes()
    const wrapper = await mountSuspended(AvaliacoesDoArtigo, {
      props: {
        slug: 'quando-trocar-o-pneu',
        hrefPrivacidade: '/ajuda/privacidade',
        estado: 'sucesso',
        primeira,
        itens: primeira.itens,
        restantes: 0,
      },
      global: {
        provide: {
          [SIMBOLO_AVALIACOES_DO_ARTIGO as unknown as string]:
            criarAvaliacoesDoArtigoGatewayFalso(),
          [SIMBOLO_MEDIDOR as unknown as string]: medidor,
        },
      },
    })

    await preencher(wrapper)
    await enviar(wrapper)

    expect(medidor.eventos).toEqual([
      { nome: 'avaliacao_enviada', artigo: 'quando-trocar-o-pneu', nota: 5 },
    ])
  })
})
