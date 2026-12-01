import { Dinheiro, HtmlSeguro, Imagem } from '#layers/shared'
import { Giro360 } from '../giro-360'
import { IndiceCarga, IndiceVelocidade } from '../indices'
import { Preco } from '../preco'
import { Produto, type DadosDoProduto, type VeiculoCompativel } from '../produto'
import type { ProdutoResumo } from '../produto-resumo'

// T-0303/T-0313 (docs/testing.md, "Fábricas"): um ProdutoResumo válido, em estoque e em
// promoção, com o selo de frete padrão ("Frete grátis Sul e Sudeste acima de R$ 1.000,00").
function umDinheiro(centavos: number): Dinheiro {
  const resultado = Dinheiro.deCentavos(centavos)
  if (!resultado.ok) throw new Error(`umProdutoResumo: ${resultado.erro.motivo}`)
  return resultado.valor
}

function umPreco(): Preco {
  const resultado = Preco.de({
    parcelado: { total: umDinheiro(60000), parcelas: 12, valorParcela: umDinheiro(5000) },
    aVista: { valor: umDinheiro(54000), descontoPercentual: 10 },
    de: umDinheiro(70000),
  })
  if (!resultado.ok) throw new Error(`umProdutoResumo: ${resultado.erro.motivo}`)
  return resultado.valor
}

function umaImagem(): Imagem {
  const resultado = Imagem.de({
    src: '/img/produtos/exemplo.webp',
    largura: 320,
    altura: 284,
    alt: 'Pneu Hankook Ventus Prime 2 K115 225/45 R17 91V',
  })
  if (!resultado.ok) throw new Error(`umProdutoResumo: ${resultado.erro.motivo}`)
  return resultado.valor
}

export function umProdutoResumo(sobrescritas: Partial<ProdutoResumo> = {}): ProdutoResumo {
  return {
    id: '3084',
    slug: 'pneu-hankook-ventus-prime-2-k115-225-45-r17-91v',
    nome: 'Pneu Hankook Ventus Prime 2 K115 225/45 R17 91V',
    imagem: umaImagem(),
    disponibilidade: 'em_estoque',
    promocao: true,
    tem360: false,
    preco: umPreco(),
    nota: 4.5,
    totalAvaliacoes: 31,
    frete: { regiao: 'Sul e Sudeste', valorMinimo: umDinheiro(100000) },
    ...sobrescritas,
  }
}

// T-0401 (docs/testing.md, "Fábricas"): um `Produto` completo, espelho de
// `mocks/fixtures/produto-3084.json` (os testes de `ui/` não podem passar pelo mapper, que é de
// `adapters/`) — em estoque, em promoção, sem giro, com 9 veículos (2 do Golf) e 4 formas de
// pagamento. `umProdutoComGiro()` espelha o 3016 (12 quadros, 480×320) e `umProdutoSemEstoque()`,
// o 4360 (sem preço, previsão em 12/12/2026).
function valor<T>(resultado: { ok: true; valor: T } | { ok: false; erro: unknown }): T {
  if (!resultado.ok) throw new Error(`fábrica de Produto: ${JSON.stringify(resultado.erro)}`)
  return resultado.valor
}

function umHtml(html: string): HtmlSeguro {
  return valor(HtmlSeguro.criar(html, { tabelas: true }))
}

const NOME_3084 =
  'Pneu Hankook Ventus Prime 2 K115 225/45 R17 91V (Pneu Original Hyundai i30 e VW Golf)'

const VEICULOS_3084: VeiculoCompativel[] = [
  { fabricante: 'Lexus', modelo: 'IS300 RWD', versao: 'dianteira', ano: '2011' },
  { fabricante: 'Mercedes', modelo: 'C180 / C200 / C250', versao: 'CGI', ano: '2012' },
  { fabricante: 'Mercedes', modelo: 'C180 / C200 / C250', versao: 'dianteira', ano: '2012' },
  { fabricante: 'Peugeot', modelo: '408', versao: 'Allure - auto / Griffe 2.0', ano: '2016' },
  { fabricante: 'Peugeot', modelo: '408', versao: 'Todos', ano: '2011' },
  { fabricante: 'Volkswagen', modelo: 'Golf', versao: '1.6 / 2.0 Sportline / GT', ano: '2011' },
  { fabricante: 'Volkswagen', modelo: 'Golf', versao: '1.6 / 2.0 Tiptronic', ano: '2011' },
  { fabricante: 'Volkswagen', modelo: 'Jetta', versao: '2.0 Comfortline', ano: '2011' },
  { fabricante: 'Volkswagen', modelo: 'Jetta', versao: 'Trendline / Comfortline', ano: '2016' },
]

export function umProduto(sobrescritas: Partial<DadosDoProduto> = {}): Produto {
  const preco = valor(
    Preco.de({
      parcelado: { total: umDinheiro(52900), parcelas: 12, valorParcela: umDinheiro(4408) },
      aVista: { valor: umDinheiro(50255), descontoPercentual: 5 },
      de: umDinheiro(62000),
    }),
  )
  const dados: DadosDoProduto = {
    id: '3084',
    slug: 'pneu-hankook-ventus-prime-2-k115-225-45-r17-91v-pneu-original-hyundai-i30-e-vw-golf',
    nome: NOME_3084,
    marca: { slug: 'hankook', nome: 'Hankook' },
    medida: { largura: 225, altura: 45, aro: '17', rotulo: '225/45 R17' },
    departamento: { slug: 'pneus-para-carros', nome: 'Pneus para carros' },
    imagem: valor(
      Imagem.de({ src: '/img/produtos/3084-320.webp', largura: 320, altura: 284, alt: NOME_3084 }),
    ),
    disponibilidade: 'em_estoque',
    promocao: true,
    tem360: false,
    runFlat: false,
    desenho: 'Assimétrico',
    preco,
    nota: 4.9,
    totalAvaliacoes: 31,
    frete: { regiao: 'Sul e Sudeste', valorMinimo: umDinheiro(100000) },
    ean: '8808563325293',
    originalDe: 'Hyundai i30 e VW Golf',
    indiceCarga: valor(IndiceCarga.de({ codigo: '91', kg: 615 })),
    indiceVelocidade: valor(IndiceVelocidade.de({ codigo: 'V', kmh: 240 })),
    galeria: [
      valor(
        Imagem.de({
          src: '/img/produtos/3084-640.webp',
          largura: 640,
          altura: 569,
          alt: NOME_3084,
        }),
      ),
    ],
    descricao: umHtml('<p>O <strong>Pneu Hankook Ventus Prime 2 K115</strong> é esportivo.</p>'),
    ficha: [
      { rotulo: 'Medida', valor: '225/45R17' },
      { rotulo: 'Marca', valor: 'Hankook' },
      { rotulo: 'Modelo', valor: 'Ventus Prime 2 K115' },
    ],
    inmetro: valor(
      Imagem.de({
        src: '/img/produtos/inmetro/3084.webp',
        largura: 600,
        altura: 449,
        alt: `Etiqueta do INMETRO do ${NOME_3084}`,
      }),
    ),
    veiculos: VEICULOS_3084,
    garantia: '5 anos contra defeitos de fabricação, a partir da data de compra',
    formasPagamento: [
      {
        rotulo: 'À vista no Pix, boleto ou 1x no cartão',
        parcelas: 1,
        valorParcela: umDinheiro(50255),
        observacao: '5% de desconto',
      },
      {
        rotulo: 'Até 4x no cartão',
        parcelas: 4,
        valorParcela: umDinheiro(12828),
        observacao: '3% de desconto',
      },
      {
        rotulo: 'Até 10x no cartão',
        parcelas: 10,
        valorParcela: umDinheiro(5237),
        observacao: '1% de desconto',
      },
      {
        rotulo: '12x no cartão',
        parcelas: 12,
        valorParcela: umDinheiro(4408),
        observacao: 'sem juros',
      },
    ],
    migalhas: [
      { rotulo: 'Pneus para carros', href: '/c/pneus-para-carros' },
      { rotulo: 'Aro 17', href: '/c/carros-aro-17' },
      { rotulo: NOME_3084, href: null },
    ],
    perguntas: [
      { pergunta: 'Este pneu serve no meu carro?', resposta: umHtml('<p>Confira a medida.</p>') },
    ],
    seo: {
      titulo: `${NOME_3084} | TireShop`,
      descricao: `${NOME_3084}: R$ 502,55 à vista ou 12x sem juros.`,
    },
  }
  return Produto.de({ ...dados, ...sobrescritas })
}

export function umGiro(): Giro360 {
  const quadros = Array.from(
    { length: 12 },
    (_, i) => `/img/produtos/360/3016/${String(i + 1).padStart(2, '0')}.webp`,
  )
  return valor(Giro360.de({ quadros, largura: 480, altura: 320 }))
}

export function umProdutoComGiro(sobrescritas: Partial<DadosDoProduto> = {}): Produto {
  return umProduto({ tem360: true, giro360: umGiro(), originalDe: undefined, ...sobrescritas })
}

export function umProdutoSemEstoque(sobrescritas: Partial<DadosDoProduto> = {}): Produto {
  return umProduto({
    id: '4360',
    slug: 'pneu-nexen-nfera-su4-185-60-r14-82h',
    nome: 'Pneu Nexen Nfera-SU4 185/60 R14 82H',
    marca: { slug: 'nexen', nome: 'Nexen' },
    disponibilidade: 'sem_estoque',
    preco: undefined,
    formasPagamento: [],
    originalDe: undefined,
    previsaoChegada: '2026-12-12',
    ...sobrescritas,
  })
}
