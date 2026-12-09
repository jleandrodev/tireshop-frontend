import { mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { defineComponent } from 'vue'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { erroDeRede, ok } from '#layers/shared'
import { criarComparacaoStoreFalsa } from '../../application/__falsos__/comparacao-store-falsa'
import { criarProdutoRepositoryFalso } from '../../application/__falsos__/produto-repository-falso'
import {
  um3026ParaComparar,
  um3084ParaComparar,
  um4223ParaComparar,
  umProdutoDeOutraMedida,
} from '../../domain/__fabricas__/comparacao'
import { umProdutoResumo } from '../../domain/__fabricas__/produto'
import type { ListaDeProdutos } from '../../domain/portas'
import {
  SIMBOLO_CATEGORIA_REPOSITORY,
  SIMBOLO_COMPARACAO_STORE,
  SIMBOLO_PRODUTO_REPOSITORY,
} from './use-catalogo'
import { useComparacao, type Comparar } from './use-comparacao'

// T-0810 · REQ-08-02, REQ-08-04, REQ-08-05, REQ-08-14, REQ-08-17: escolha, URL, sessão e tabela
// em sincronia. A porta (`ProdutoRepositoryFalso`) e a sessão (`ComparacaoStoreFalsa`) são falsas;
// os casos de uso são os de verdade, por `useCatalogo()`.

function umaLista(): ListaDeProdutos {
  return {
    itens: [
      umProdutoResumo({ id: '3084', nome: 'Pneu Hankook Ventus Prime 2 K115 225/45 R17 91V' }),
      umProdutoResumo({ id: '3343', nome: 'Pneu Fortune FSR-701 225/45 ZR17 94Y' }),
    ],
    paginacao: { pagina: 1, porPagina: 48, total: 2, totalPaginas: 1 },
    facetas: [
      {
        chave: 'medida',
        rotulo: 'Medida',
        opcoes: [{ valor: '225/45 R17', rotulo: '225/45 R17', total: 6 }],
      },
      {
        chave: 'marca',
        rotulo: 'Marca',
        opcoes: [{ valor: 'hankook', rotulo: 'Hankook', total: 1 }],
      },
    ],
    ordenacoes: [{ valor: 'mais_vendidos', rotulo: 'Mais vendidos' }],
  }
}

function umRepositorio() {
  const repositorio = criarProdutoRepositoryFalso()
  for (const produto of [
    um3084ParaComparar(),
    um3026ParaComparar(),
    um4223ParaComparar(),
    umProdutoDeOutraMedida(),
  ]) {
    repositorio.programarProduto(produto)
  }
  repositorio.programarSucesso(umaLista())
  return repositorio
}

const montados: { unmount: () => void }[] = []

async function montar(opcoes: {
  rota: string
  repositorio?: ReturnType<typeof criarProdutoRepositoryFalso>
  sessao?: ReturnType<typeof criarComparacaoStoreFalsa>
}) {
  const repositorio = opcoes.repositorio ?? umRepositorio()
  const sessao = opcoes.sessao ?? criarComparacaoStoreFalsa()
  let comparar: Comparar | undefined
  const ComponenteDeProva = defineComponent({
    async setup() {
      comparar = await useComparacao()
      return () => null
    },
  })
  const wrapper = await mountSuspended(ComponenteDeProva, {
    route: opcoes.rota,
    global: {
      plugins: [createPinia()],
      provide: {
        [SIMBOLO_PRODUTO_REPOSITORY as unknown as string]: repositorio,
        [SIMBOLO_CATEGORIA_REPOSITORY as unknown as string]: {},
        [SIMBOLO_COMPARACAO_STORE as unknown as string]: sessao,
      },
    },
  })
  montados.push(wrapper)
  await flushPromises()
  if (!comparar) throw new Error('useComparacao não rodou')
  return { wrapper, comparar, repositorio, sessao, router: wrapper.vm.$router }
}

// Todos os testes rodam no mesmo app de teste: as chaves fixas do `useAsyncData` e do `useState`
// guardariam o resultado do teste anterior sem isto (mesmo motivo de `use-listagem.spec.ts`). E o
// componente do teste anterior precisa sair: enquanto ele existe, o `useAsyncData('comparar')` dele
// (com a porta falsa dele) é o que responde pela chave.
afterEach(() => {
  for (const wrapper of montados.splice(0)) wrapper.unmount()
  clearNuxtData((chave) => chave.startsWith('comparar'))
  clearNuxtState((chave) => chave.startsWith('comparar'))
})

describe('useComparacao: escolha, URL e sessão', () => {
  test('com ?p=3084,3026 na URL, a escolha é essa, e ela é gravada na sessão', async () => {
    const sessao = criarComparacaoStoreFalsa(['4223'])

    const { comparar } = await montar({ rota: '/?p=3084,3026', sessao })

    expect(comparar.escolha.value.ids).toEqual(['3084', '3026'])
    expect(sessao.gravacoes.at(-1)).toEqual(['3084', '3026'])
  })

  test('sem ?p e com 3084 e 4223 na sessão, a escolha vem da sessão e a URL ganha ?p=3084,4223', async () => {
    const sessao = criarComparacaoStoreFalsa(['3084', '4223'])

    const { comparar, router } = await montar({ rota: '/', sessao })
    await flushPromises()

    expect(comparar.escolha.value.ids).toEqual(['3084', '4223'])
    await vi.waitFor(() => expect(router.currentRoute.value.query.p).toBe('3084,4223'))
    expect(comparar.produtos.value.map((produto) => produto.id)).toEqual(['3084', '4223'])
  })

  test('sem ?p e sem sessão, a escolha é vazia e a URL não ganha ?p', async () => {
    const { comparar, router } = await montar({ rota: '/' })

    expect(comparar.escolha.value.ids).toEqual([])
    await vi.waitFor(() => expect(router.currentRoute.value.query.p).toBeUndefined())
    expect(comparar.estado.value).toBe('vazio')
  })

  test("alternar('4223') marca; de novo, desmarca; com 4 escolhidos, um quinto não muda nada", async () => {
    const { comparar, router, sessao } = await montar({ rota: '/?p=3084,3026' })

    comparar.alternar('4223')
    await flushPromises()
    expect(comparar.escolha.value.ids).toEqual(['3084', '3026', '4223'])
    await vi.waitFor(() => expect(router.currentRoute.value.query.p).toBe('3084,3026,4223'))
    expect(sessao.gravacoes.at(-1)).toEqual(['3084', '3026', '4223'])

    comparar.alternar('4223')
    await flushPromises()
    expect(comparar.escolha.value.ids).toEqual(['3084', '3026'])

    comparar.alternar('4223')
    comparar.alternar('2715')
    await flushPromises()
    expect(comparar.estaCheia.value).toBe(true)
    comparar.alternar('3343')
    await flushPromises()
    expect(comparar.escolha.value.ids).toEqual(['3084', '3026', '4223', '2715'])
    expect(comparar.estaCheia.value).toBe(true)
  })

  test('remover tira o pneu da escolha e da URL', async () => {
    const { comparar, router } = await montar({ rota: '/?p=3084,3026,4223' })

    comparar.remover('3026')
    await flushPromises()

    expect(comparar.escolha.value.ids).toEqual(['3084', '4223'])
    await vi.waitFor(() => expect(router.currentRoute.value.query.p).toBe('3084,4223'))
  })

  test('limpar() esvazia a escolha, a sessão e o ?p', async () => {
    const { comparar, router, sessao } = await montar({ rota: '/?p=3084,3026' })

    comparar.limpar()
    await flushPromises()

    expect(comparar.escolha.value.ids).toEqual([])
    expect(sessao.ler()).toEqual([])
    await vi.waitFor(() => expect(router.currentRoute.value.query.p).toBeUndefined())
    expect(comparar.estado.value).toBe('vazio')
  })
})

describe('useComparacao: a tabela', () => {
  test('com 2 ou mais, chama compararProdutos e expõe produtos, linhas, melhores, iguais, aviso e resumo', async () => {
    const { comparar, repositorio } = await montar({ rota: '/?p=3084,3026,4223' })

    expect(repositorio.chamadasDePorIds).toEqual([['3084', '3026', '4223']])
    expect(comparar.estado.value).toBe('sucesso')
    expect(comparar.produtos.value.map((produto) => produto.id)).toEqual(['3084', '3026', '4223'])
    expect(comparar.linhas.value).toHaveLength(15)
    expect(comparar.melhores.value.get('precoAVista')).toEqual(new Set(['4223']))
    expect(comparar.iguais.value.has('medida')).toBe(true)
    expect(comparar.avisoDeMedidas.value).toBeUndefined()
    expect(comparar.resumo.value.destaques.map((destaque) => destaque.produtoId)).toEqual([
      '4223',
      '3084',
      '3084',
    ])
  })

  test('com medidas diferentes, expõe o aviso', async () => {
    const { comparar } = await montar({ rota: '/?p=3084,2715' })

    expect(comparar.avisoDeMedidas.value).toBe(
      'Atenção: são medidas diferentes. Compare só pneus que servem no mesmo veículo.',
    )
  })

  test('com menos de 2, não chama compararProdutos; o resumo é vazio', async () => {
    const { comparar, repositorio } = await montar({ rota: '/' })

    expect(repositorio.chamadasDePorIds).toEqual([])
    expect(comparar.resumo.value.destaques).toEqual([])
    expect(comparar.linhas.value.every((linha) => linha.celulas.length === 0)).toBe(true)
  })

  test('com 1 escolhido, busca esse produto (obterProduto) para o nome da etiqueta e a medida inicial do seletor', async () => {
    const { comparar, repositorio } = await montar({ rota: '/?p=3084' })

    expect(repositorio.chamadasDeObter).toEqual(['3084'])
    expect(repositorio.chamadasDePorIds).toEqual([])
    expect(comparar.estado.value).toBe('vazio')
    expect(comparar.escolhidos.value).toEqual([
      {
        id: '3084',
        nome: 'Hankook Ventus Prime 2 K115 225/45 R17 91V (Pneu Original Hyundai i30 e VW Golf)',
      },
    ])
    expect(comparar.filtro.value).toMatchObject({ largura: '225', altura: '45', aro: '17' })
    expect(repositorio.chamadas.at(-1)?.facetas.get('medida')).toEqual(new Set(['225/45 R17']))
  })

  test('código que volta em naoEncontrados sai da escolha e da URL', async () => {
    const { comparar, router } = await montar({ rota: '/?p=3084,9999,4223' })
    await flushPromises()

    expect(comparar.escolha.value.ids).toEqual(['3084', '4223'])
    await vi.waitFor(() => expect(router.currentRoute.value.query.p).toBe('3084,4223'))
    expect(comparar.produtos.value.map((produto) => produto.id)).toEqual(['3084', '4223'])
  })

  test('com 1 escolhido inexistente, ele sai da escolha', async () => {
    const { comparar } = await montar({ rota: '/?p=9999' })
    await flushPromises()

    expect(comparar.escolha.value.ids).toEqual([])
  })

  test('mantém a tabela anterior enquanto atualiza, e mostra a nova quando chega', async () => {
    const repositorio = umRepositorio()
    const { comparar } = await montar({ rota: '/?p=3084,3026', repositorio })
    const original = repositorio.porIds
    let soltar: () => void = () => {}
    repositorio.porIds = (ids) =>
      new Promise((resolver) => {
        soltar = () => resolver(original(ids))
      })

    comparar.alternar('4223')
    await flushPromises()

    expect(comparar.estado.value).toBe('sucesso')
    expect(comparar.atualizando.value).toBe(true)
    expect(comparar.produtos.value.map((produto) => produto.id)).toEqual(['3084', '3026'])

    soltar()
    await flushPromises()

    expect(comparar.atualizando.value).toBe(false)
    expect(comparar.produtos.value.map((produto) => produto.id)).toEqual(['3084', '3026', '4223'])
  })

  test('com falha, expõe estado erro; tentarDeNovo() busca de novo', async () => {
    const repositorio = umRepositorio()
    const original = repositorio.porIds
    let falhar = true
    repositorio.porIds = async (ids) =>
      falhar ? { ok: false, erro: erroDeRede('x') } : original(ids)

    const { comparar } = await montar({ rota: '/?p=3084,3026', repositorio })

    expect(comparar.estado.value).toBe('erro')
    expect(comparar.erro.value?.tipo).toBe('ErroDeRede')

    falhar = false
    await comparar.tentarDeNovo()
    await flushPromises()

    expect(comparar.estado.value).toBe('sucesso')
    expect(comparar.erro.value).toBeNull()
  })

  test('de 1 para 2 escolhidos, o estado é carregando até a comparação chegar', async () => {
    const repositorio = umRepositorio()
    const { comparar } = await montar({ rota: '/?p=3084', repositorio })
    let soltar: () => void = () => {}
    repositorio.porIds = () =>
      new Promise((resolver) => {
        soltar = () => resolver(ok([um3084ParaComparar(), um4223ParaComparar()]))
      })

    comparar.alternar('4223')
    await flushPromises()
    expect(comparar.estado.value).toBe('carregando')

    soltar()
    await flushPromises()
    expect(comparar.estado.value).toBe('sucesso')
  })
})

describe('useComparacao: o seletor', () => {
  test('expõe a lista, as opções dos filtros e o estado; filtrar refaz a busca', async () => {
    const { comparar, repositorio } = await montar({ rota: '/' })

    expect(comparar.estadoDaLista.value).toBe('sucesso')
    expect(comparar.candidatos.value.map((item) => item.id)).toEqual(['3084', '3343'])
    expect(comparar.opcoes.value.marca.map((opcao) => opcao.rotulo)).toEqual(['Hankook'])
    expect(comparar.filtro.value).toEqual({
      largura: '',
      altura: '',
      aro: '',
      marca: '',
      preco: '',
    })

    comparar.filtrar({ largura: '225', altura: '45', aro: '17', marca: 'hankook', preco: '' })
    await flushPromises()

    expect(repositorio.chamadas.at(-1)?.facetas.get('marca')).toEqual(new Set(['hankook']))
  })

  test('a opção escolhida que some da resposta continua no filtro, com o último rótulo', async () => {
    const repositorio = umRepositorio()
    const { comparar } = await montar({ rota: '/', repositorio })

    repositorio.programarSucesso({ ...umaLista(), itens: [], facetas: [] })
    comparar.filtrar({ marca: 'hankook', preco: '0-450' })
    await flushPromises()

    expect(comparar.estadoDaLista.value).toBe('vazio')
    expect(comparar.opcoes.value.marca).toEqual([{ valor: 'hankook', rotulo: 'Hankook', total: 0 }])
    expect(comparar.opcoes.value.preco).toEqual([{ valor: '0-450', rotulo: '0-450', total: 0 }])
  })

  test('com falha na lista, estado erro e tentarDeNovoDaLista()', async () => {
    const repositorio = umRepositorio()
    repositorio.programarFalha(erroDeRede('x'))
    const { comparar } = await montar({ rota: '/', repositorio })

    expect(comparar.estadoDaLista.value).toBe('erro')
    expect(comparar.erroDaLista.value?.tipo).toBe('ErroDeRede')

    repositorio.programarSucesso(umaLista())
    await comparar.tentarDeNovoDaLista()
    await flushPromises()
    expect(comparar.estadoDaLista.value).toBe('sucesso')
  })

  test('a escolha vinda da sessão filtra Largura, Altura e Aro, se o cliente não mexeu no filtro', async () => {
    const sessao = criarComparacaoStoreFalsa(['3084', '4223'])

    const { comparar } = await montar({ rota: '/', sessao })
    await flushPromises()

    expect(comparar.filtro.value).toMatchObject({ largura: '225', altura: '45', aro: '17' })
  })

  test('expõe as opções de Largura, Altura e Aro, tiradas da faceta de medida', async () => {
    const { comparar } = await montar({ rota: '/' })

    expect(comparar.opcoes.value.largura.map((opcao) => opcao.valor)).toEqual(['225'])
    expect(comparar.opcoes.value.altura.map((opcao) => opcao.valor)).toEqual(['45'])
    expect(comparar.opcoes.value.aro.map((opcao) => opcao.valor)).toEqual(['17'])
  })
})
