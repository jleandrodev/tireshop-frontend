import { Dinheiro, Imagem } from '#layers/shared'
import { IndiceCarga, IndiceVelocidade } from '../indices'
import { Preco } from '../preco'
import type { DadosDoProduto, LinhaDaFicha, Produto } from '../produto'
import { umProduto } from './produto'

// T-0802 (docs/testing.md, "Fábricas"): os três produtos de `mocks/fixtures/produtos-comparar.json`
// (3084 Hankook, 3026 Bridgestone e 4223 Firestone, os três 225/45 R17), como `Produto` — os
// testes de `ui/` não podem passar pelo mapper, que é de `adapters/`. Só os campos que o Comparar
// lê são fiéis à fixture; o resto vem de `umProduto()`.
function valor<T>(resultado: { ok: true; valor: T } | { ok: false; erro: unknown }): T {
  if (!resultado.ok) throw new Error(`fábrica da comparação: ${JSON.stringify(resultado.erro)}`)
  return resultado.valor
}

function reais(centavos: number): Dinheiro {
  return valor(Dinheiro.deCentavos(centavos))
}

function umPreco(aVista: number, total: number, parcela: number, de: number): Preco {
  return valor(
    Preco.de({
      parcelado: { total: reais(total), parcelas: 12, valorParcela: reais(parcela) },
      aVista: { valor: reais(aVista), descontoPercentual: 5 },
      de: reais(de),
    }),
  )
}

function umaFicha(dados: {
  medida: string
  marca: string
  modelo: string
  carga: string
  velocidade: string
  treadwear: string
  tracao: string
  temperatura: string
  desenho: string
}): LinhaDaFicha[] {
  return [
    { rotulo: 'Medida', valor: dados.medida },
    { rotulo: 'Marca', valor: dados.marca },
    { rotulo: 'Modelo', valor: dados.modelo },
    { rotulo: 'Índice de Carga', valor: dados.carga },
    { rotulo: 'Índice de Velocidade', valor: dados.velocidade },
    { rotulo: 'Treadwear', valor: dados.treadwear },
    { rotulo: 'Tração', valor: dados.tracao },
    { rotulo: 'Temperatura', valor: dados.temperatura },
    { rotulo: 'Construção', valor: 'Radial' },
    { rotulo: 'Tipo de Construção', valor: 'Sem Câmara' },
    { rotulo: 'Desenho', valor: dados.desenho },
    { rotulo: 'Garantia', valor: GARANTIA },
    { rotulo: 'Pneu é Run Flat', valor: 'Não' },
  ]
}

const GARANTIA = '5 anos contra defeitos de fabricação, a partir da data de compra'

function imagem(id: string, nome: string): Imagem {
  return valor(
    Imagem.de({ src: `/img/produtos/${id}-320.webp`, largura: 320, altura: 284, alt: nome }),
  )
}

function inmetro(id: string, nome: string, altura = 449): Imagem {
  return valor(
    Imagem.de({
      src: `/img/produtos/inmetro/${id}.webp`,
      largura: 600,
      altura,
      alt: `Etiqueta do INMETRO do ${nome}`,
    }),
  )
}

export const NOME_DO_3026 = 'Pneu Bridgestone Turanza T005 225/45 R17 91W'
export const NOME_DO_4223 = 'Pneu Firestone F-700+ 225/45 R17 91W'

export function um3084ParaComparar(sobrescritas: Partial<DadosDoProduto> = {}): Produto {
  const base = umProduto()
  return umProduto({
    ficha: umaFicha({
      medida: '225/45R17',
      marca: 'Hankook',
      modelo: 'Ventus Prime 2 K115',
      carga: '91 - 615 kg',
      velocidade: 'V - 240 km/h',
      treadwear: '320',
      tracao: 'A',
      temperatura: 'A',
      desenho: 'Assimétrico',
    }),
    inmetro: inmetro('3084', base.nome),
    ...sobrescritas,
  })
}

export function um3026ParaComparar(sobrescritas: Partial<DadosDoProduto> = {}): Produto {
  return umProduto({
    id: '3026',
    slug: 'pneu-bridgestone-turanza-t005-225-45-r17-91w',
    nome: NOME_DO_3026,
    marca: { slug: 'bridgestone', nome: 'Bridgestone' },
    imagem: imagem('3026', NOME_DO_3026),
    preco: umPreco(49875, 52500, 4375, 73000),
    nota: 4.6,
    totalAvaliacoes: 33,
    originalDe: undefined,
    ean: undefined,
    desenho: undefined,
    indiceVelocidade: valor(IndiceVelocidade.de({ codigo: 'W', kmh: 270 })),
    ficha: umaFicha({
      medida: '225/45R17',
      marca: 'Bridgestone',
      modelo: 'Turanza T005',
      carga: '91 - 615 kg',
      velocidade: 'W - 270 km/h',
      treadwear: '380',
      tracao: 'A',
      temperatura: 'A',
      desenho: '',
    }),
    inmetro: inmetro('3026', NOME_DO_3026),
    ...sobrescritas,
  })
}

export function um4223ParaComparar(sobrescritas: Partial<DadosDoProduto> = {}): Produto {
  return umProduto({
    id: '4223',
    slug: 'pneu-firestone-f-700-225-45-r17-91w',
    nome: NOME_DO_4223,
    marca: { slug: 'firestone', nome: 'Firestone' },
    imagem: imagem('4223', NOME_DO_4223),
    preco: umPreco(44555, 46900, 3908, 62000),
    nota: 4.8,
    totalAvaliacoes: 30,
    originalDe: undefined,
    ean: '7893091000003',
    desenho: 'Simétrico',
    indiceCarga: valor(IndiceCarga.de({ codigo: '91', kg: 615 })),
    indiceVelocidade: valor(IndiceVelocidade.de({ codigo: 'W', kmh: 270 })),
    ficha: umaFicha({
      medida: '225/45R17',
      marca: 'Firestone',
      modelo: 'F-700+',
      carga: '91 - 615 kg',
      velocidade: 'W - 270 km/h',
      treadwear: '200',
      tracao: 'B',
      temperatura: 'B',
      desenho: 'Simétrico',
    }),
    inmetro: inmetro('4223', NOME_DO_4223, 338),
    ...sobrescritas,
  })
}

/** Os três de `produtos-comparar.json`, na ordem da fixture: 3084, 3026 e 4223. */
export function osProdutosDaComparacao(): Produto[] {
  return [um3084ParaComparar(), um3026ParaComparar(), um4223ParaComparar()]
}

/** Um quarto pneu de outra medida (205/55 R17), para o aviso de medidas diferentes. */
export function umProdutoDeOutraMedida(sobrescritas: Partial<DadosDoProduto> = {}): Produto {
  return umProduto({
    id: '2715',
    slug: 'pneu-fortune-fsr-702-205-55-r17-95w',
    nome: 'Pneu Fortune FSR-702 205/55 R17 95W',
    marca: { slug: 'fortune', nome: 'Fortune' },
    medida: { largura: 205, altura: 55, aro: '17', rotulo: '205/55 R17' },
    originalDe: undefined,
    ...sobrescritas,
  })
}
