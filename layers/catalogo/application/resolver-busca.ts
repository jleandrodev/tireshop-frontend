import { falha, ok, rotas, type Result } from '#layers/shared'
import { Medida, type MedidaInvalida } from '../domain/medida'
import type { OpcoesDeMedida } from '../domain/opcoes-de-medida'
import { slugDaMedida, slugDoAro } from '../domain/slug-de-busca'

// T-0504 · REQ-05-08, REQ-05-11 (docs/domain/catalogo.md): transforma a seleção da busca (ou só
// o aro, ou a medida inteira — vinda do formulário ou de um veículo escolhido) na rota de
// destino, sempre via `rotas.categoria` — nunca texto solto em outro lugar. `motivo` é um
// código curto (`'largura' | 'altura' | 'aro' | 'sem_produto'`), não uma frase: quem mostra a
// mensagem pro usuário decide o texto.
export type SelecaoDeBusca = {
  readonly largura?: number
  readonly altura?: number
  readonly aro?: string
}

export function resolverBusca(
  selecao: SelecaoDeBusca,
  opcoes?: OpcoesDeMedida,
): Result<string, MedidaInvalida> {
  if (selecao.aro !== undefined && selecao.largura === undefined && selecao.altura === undefined) {
    return ok(rotas.categoria(slugDoAro(selecao.aro)))
  }

  if (selecao.largura === undefined) {
    return falha({ tipo: 'MedidaInvalida', motivo: 'largura' })
  }
  if (selecao.altura === undefined) {
    return falha({ tipo: 'MedidaInvalida', motivo: 'altura' })
  }
  if (selecao.aro === undefined) {
    return falha({ tipo: 'MedidaInvalida', motivo: 'aro' })
  }

  const medida = Medida.de({ largura: selecao.largura, altura: selecao.altura, aro: selecao.aro })
  if (!medida.ok) return medida

  if (opcoes && !opcoes.existe(medida.valor)) {
    return falha({ tipo: 'MedidaInvalida', motivo: 'sem_produto' })
  }

  return ok(rotas.categoria(slugDaMedida(medida.valor)))
}
