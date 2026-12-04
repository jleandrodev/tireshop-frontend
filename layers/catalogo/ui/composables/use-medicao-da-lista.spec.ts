import { mountSuspended } from '@nuxt/test-utils/runtime'
import { defineComponent, nextTick, shallowRef } from 'vue'
import { describe, expect, test } from 'vitest'
import { criarMedidorFalso, SIMBOLO_MEDIDOR } from '#layers/shared'
import { umProdutoResumo } from '../../domain/__fabricas__/produto'
import { useMedicaoDaLista } from './use-medicao-da-lista'

// T-1709 · REQ-17-03

describe('useMedicaoDaLista', () => {
  test('mede a lista ao montar e a cada troca, e o produto escolhido pelo link', async () => {
    const medidor = criarMedidorFalso()
    const produto = umProdutoResumo({ id: '3084' })
    const produtos = shallowRef([produto])
    const Prova = defineComponent({
      setup: () => useMedicaoDaLista('Pneus', () => produtos.value),
      template:
        '<div @click.prevent="aoEscolher"><a href="/p/3084/pneu"><span>x</span></a><a href="/c/x">y</a></div>',
    })
    const wrapper = await mountSuspended(Prova, {
      global: { provide: { [SIMBOLO_MEDIDOR as unknown as string]: medidor } },
    })

    await wrapper.get('span').trigger('click')
    await wrapper.get('a[href="/c/x"]').trigger('click')
    produtos.value = []
    await nextTick()
    produtos.value = [produto]
    await nextTick()

    expect(medidor.eventos.map((evento) => evento.nome)).toEqual([
      'view_item_list',
      'select_item',
      'view_item_list',
    ])
    expect(medidor.eventos[1]).toMatchObject({
      ecommerce: { item_list_name: 'Pneus', items: [{ item_id: '3084' }] },
    })
  })
})
