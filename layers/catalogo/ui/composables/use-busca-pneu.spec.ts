import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import { defineComponent, nextTick } from 'vue'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { erroDeRede, falha, ok } from '#layers/shared'
import { criarBuscaPneuGatewayFalso } from '../../application/__falsos__/busca-pneu-gateway-falso'
import { umasOpcoesDeMedida } from '../../domain/__fabricas__/opcoes-de-medida'
import type { OpcoesDeVeiculo } from '../../domain/opcoes-de-veiculo'
import { SIMBOLO_BUSCA_PNEU_GATEWAY } from './use-catalogo'
import { useBuscaPneu } from './use-busca-pneu'

// `navigateTo` real renderiza a página de destino (`/c/[slug].vue`) — pesado e sem nada a ver com
// este composable, que só promete chamar `navigateTo` com a URL certa. `mockNuxtImport` troca o
// import automático do Nuxt por um espião, mesmo mecanismo pensado pra isto (docs do
// `@nuxt/test-utils`).
const navegarMock = mockNuxtImport('navigateTo', () => vi.fn())

// T-0507 · REQ-05-08, REQ-05-12, REQ-05-13: `BuscaPneuGateway` (T-0503/T-0505) chega por injeção,
// mesmo padrão de `useCatalogo` (T-0312). A chave do `useAsyncData` das opções de medida é FIXA
// (`busca-medidas`, não derivada de critério como em `useListagem`/T-0315) — de propósito, pra
// duas montagens na mesma página (filtro completo e compacto) compartilharem a mesma busca.
// `lazy: true` (ao contrário de `useListagem`): o filtro não pode travar o Suspense da página
// inteira (REQ-05-12, "os campos ficam travados com o exemplo" enquanto carrega).
//
// Por ser uma chave FIXA (ao contrário da chave por critério de `useListagem`), toda montagem
// deste arquivo disputa a MESMA entrada em `nuxtApp._asyncData['busca-medidas']` — sem desmontar
// o wrapper no fim de cada teste, o handler da primeira montagem (fechado sobre o gateway falso
// daquele teste) sobrevive e é reexecutado pelas montagens seguintes, mesmo com outro gateway
// injetado. Por isso `wrapper.unmount()` em todo `afterEach` (aciona `_off()`/`_init = false`,
// forçando a próxima montagem a reconstruir a entrada com o próprio handler).
const wrappersMontados: Array<Awaited<ReturnType<typeof mountSuspended>>> = []

async function montar(
  gateway: ReturnType<typeof criarBuscaPneuGatewayFalso>,
  rota = '/',
  opcoesDeUso?: Parameters<typeof useBuscaPneu>[0],
): Promise<{
  wrapper: Awaited<ReturnType<typeof mountSuspended>>
  buscaPneu: ReturnType<typeof useBuscaPneu>
}> {
  let retorno: ReturnType<typeof useBuscaPneu> | undefined
  const ComponenteDeProva = defineComponent({
    setup() {
      retorno = useBuscaPneu(opcoesDeUso)
      return () => null
    },
  })
  const wrapper = await mountSuspended(ComponenteDeProva, {
    route: rota,
    global: { provide: { [SIMBOLO_BUSCA_PNEU_GATEWAY as unknown as string]: gateway } },
  })
  wrappersMontados.push(wrapper)
  await nextTick()
  if (!retorno) throw new Error('useBuscaPneu não rodou')
  return { wrapper, buscaPneu: retorno }
}

afterEach(() => {
  for (const wrapper of wrappersMontados.splice(0)) wrapper.unmount()
  clearNuxtData((chave) => chave === 'busca-medidas')
  navegarMock.mockClear()
  vi.restoreAllMocks()
})

async function flushPromises(): Promise<void> {
  for (let vez = 0; vez < 5; vez += 1) {
    await new Promise((resolve) => setTimeout(resolve, 0))
    await nextTick()
  }
}

const BASE_VEICULO = { aviso: 'Não achou seu veículo?', ilustrativo: true }

describe('useBuscaPneu', () => {
  test('expõe opcoes e estado (carregando, depois sucesso) das opções de medida', async () => {
    const gateway = criarBuscaPneuGatewayFalso()
    const esperado = umasOpcoesDeMedida()
    gateway.programarSucessoDeMedida(esperado)
    let liberar: (() => void) | undefined
    const espera = new Promise<void>((resolve) => {
      liberar = resolve
    })
    const original = gateway.obterOpcoesDeMedida.bind(gateway)
    gateway.obterOpcoesDeMedida = async () => {
      await espera
      return original()
    }

    const { buscaPneu } = await montar(gateway)

    expect(buscaPneu.estado.value).toBe('carregando')
    expect(buscaPneu.opcoes.value).toBeNull()

    liberar?.()
    await flushPromises()

    expect(buscaPneu.estado.value).toBe('sucesso')
    expect(buscaPneu.opcoes.value).toBe(esperado)
  })

  test('expõe estado erro quando a porta das medidas falha', async () => {
    const gateway = criarBuscaPneuGatewayFalso()
    gateway.obterOpcoesDeMedida = () => Promise.resolve(falha(erroDeRede('tempo esgotado')))

    const { buscaPneu } = await montar(gateway)
    await flushPromises()

    expect(buscaPneu.estado.value).toBe('erro')
    expect(buscaPneu.opcoes.value).toBeNull()
  })

  test('duas chamadas na mesma página (filtro completo e compacto) provocam uma busca só', async () => {
    const gateway = criarBuscaPneuGatewayFalso()
    gateway.programarSucessoDeMedida(umasOpcoesDeMedida())
    const espiao = vi.spyOn(gateway, 'obterOpcoesDeMedida')

    let completo: ReturnType<typeof useBuscaPneu> | undefined
    let compacto: ReturnType<typeof useBuscaPneu> | undefined
    const ComponenteDeProva = defineComponent({
      setup() {
        completo = useBuscaPneu()
        compacto = useBuscaPneu()
        return () => null
      },
    })
    const wrapper = await mountSuspended(ComponenteDeProva, {
      global: { provide: { [SIMBOLO_BUSCA_PNEU_GATEWAY as unknown as string]: gateway } },
    })
    wrappersMontados.push(wrapper)
    await flushPromises()

    expect(espiao).toHaveBeenCalledTimes(1)
    expect(completo?.opcoes.value).toBe(compacto?.opcoes.value)
  })

  test('buscar({ largura, altura, aro }) navega para /c/225-45-r17', async () => {
    const gateway = criarBuscaPneuGatewayFalso()
    gateway.programarSucessoDeMedida(umasOpcoesDeMedida())

    const { buscaPneu } = await montar(gateway)
    await flushPromises()

    const resultado = buscaPneu.buscar({ largura: 225, altura: 45, aro: '17' })

    expect(resultado).toBeUndefined()
    expect(navegarMock).toHaveBeenCalledWith('/c/225-45-r17')
  })

  test('buscarPorTexto("225/45R17") navega para a mesma rota', async () => {
    const gateway = criarBuscaPneuGatewayFalso()
    gateway.programarSucessoDeMedida(umasOpcoesDeMedida())

    const { buscaPneu } = await montar(gateway)
    await flushPromises()

    const resultado = buscaPneu.buscarPorTexto('225/45R17')

    expect(resultado).toBeUndefined()
    expect(navegarMock).toHaveBeenCalledWith('/c/225-45-r17')
  })

  test('buscarPorTexto("pneu barato") não navega e devolve a mensagem de erro', async () => {
    const gateway = criarBuscaPneuGatewayFalso()
    gateway.programarSucessoDeMedida(umasOpcoesDeMedida())

    const { buscaPneu } = await montar(gateway)
    await flushPromises()

    const resultado = buscaPneu.buscarPorTexto('pneu barato')

    expect(resultado).toBe('Digite a medida como está no pneu, por exemplo 225/45R17.')
    expect(navegarMock).not.toHaveBeenCalled()
  })

  test('tentarDeNovo() refaz a busca das opções', async () => {
    const gateway = criarBuscaPneuGatewayFalso()
    gateway.obterOpcoesDeMedida = () => Promise.resolve(falha(erroDeRede('tempo esgotado')))

    const { buscaPneu } = await montar(gateway)
    await flushPromises()
    expect(buscaPneu.estado.value).toBe('erro')

    const esperado = umasOpcoesDeMedida()
    gateway.obterOpcoesDeMedida = () => Promise.resolve(ok(esperado))
    await buscaPneu.tentarDeNovo()

    expect(buscaPneu.estado.value).toBe('sucesso')
    expect(buscaPneu.opcoes.value).toBe(esperado)
  })

  test('carregarVeiculos({ fabricante }) chama listarVeiculos e expõe o próprio estado, separado do das medidas', async () => {
    const gateway = criarBuscaPneuGatewayFalso()
    gateway.programarSucessoDeMedida(umasOpcoesDeMedida())
    const opcoesDeVeiculo: OpcoesDeVeiculo = {
      ...BASE_VEICULO,
      fabricantes: ['Hyundai', 'Toyota'],
      modelos: ['i30', 'HB20'],
    }
    gateway.programarSucessoDeVeiculos(opcoesDeVeiculo)

    const { buscaPneu } = await montar(gateway)
    await flushPromises()

    expect(buscaPneu.estadoDeVeiculos.value).toBe('ocioso')

    const promessa = buscaPneu.carregarVeiculos({ fabricante: 'Hyundai' })
    expect(buscaPneu.estadoDeVeiculos.value).toBe('carregando')
    await promessa

    expect(buscaPneu.estadoDeVeiculos.value).toBe('sucesso')
    expect(buscaPneu.veiculos.value).toEqual(opcoesDeVeiculo)
    expect(buscaPneu.estado.value).toBe('sucesso')
    expect(gateway.chamadas.at(-1)).toEqual({ fabricante: 'Hyundai' })
  })

  // `{ lazy: false }` trava o SSR via `onServerPrefetch` (Nuxt), que só existe em
  // `import.meta.server` — inerte neste ambiente de teste (`mountSuspended` não é SSR de
  // verdade). Por isso este teste só confirma que a opção chega inteira ao composable e que o
  // resultado final é o mesmo; o travamento em si é verificado rodando a página de categoria de
  // verdade (T-0512, `tests/e2e/busca-categoria.spec.ts`).
  test('com { lazy: false }, o composable aceita a opção e resolve normalmente', async () => {
    const gateway = criarBuscaPneuGatewayFalso()
    const esperado = umasOpcoesDeMedida()
    gateway.programarSucessoDeMedida(esperado)

    const { buscaPneu } = await montar(gateway, '/', { lazy: false })
    await flushPromises()

    expect(buscaPneu.estado.value).toBe('sucesso')
    expect(buscaPneu.opcoes.value).toBe(esperado)
  })
})
