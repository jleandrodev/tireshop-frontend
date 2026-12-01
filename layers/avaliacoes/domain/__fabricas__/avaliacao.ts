import { Avaliacao, type DadosDaAvaliacao } from '../avaliacao'
import { Nota } from '../nota'
import { ResumoAvaliacoes } from '../resumo-avaliacoes'

// T-0702 (docs/testing.md, "Fábricas"): avaliações e resumos válidos, com sobrescritas. As
// funções `...ComoDaApi` montam, sem passar pelo adaptador (`ui/` não importa `adapters/`), os
// mesmos dados de `avaliacoes-resumo.json`, `produto-3084-avaliacoes-resumo.json` e
// `produto-3084-avaliacoes.json`.
export function umaAvaliacao(sobrescritas: Partial<DadosDaAvaliacao> = {}): Avaliacao {
  const resultado = Avaliacao.criar({
    id: '3084-7',
    autor: 'Rafael J.',
    iniciais: 'RJ',
    cidade: 'Sorocaba, SP',
    data: new Date('2026-08-03T00:00:00Z'),
    nota: 5,
    texto: 'Troquei os quatro e o consumo de combustível caiu um pouco. Satisfeito.',
    ...sobrescritas,
  })
  if (!resultado.ok)
    throw new Error('avaliação de prova inválida: ' + JSON.stringify(resultado.erro))
  return resultado.valor
}

export function umaNota(valor = 4.9): Nota {
  const resultado = Nota.criar(valor)
  if (!resultado.ok) throw new Error('nota de prova inválida')
  return resultado.valor
}

export function umResumo(
  sobrescritas: Partial<{
    nota: number
    total: number
    destaques: readonly Avaliacao[]
    ilustrativo: boolean
  }> = {},
): ResumoAvaliacoes {
  const resultado = ResumoAvaliacoes.criar({
    nota: umaNota(sobrescritas.nota ?? 4.9),
    total: sobrescritas.total ?? 31,
    destaques: sobrescritas.destaques ?? DESTAQUES_DO_3084.map(paraAvaliacao),
    ilustrativo: sobrescritas.ilustrativo ?? true,
  })
  if (!resultado.ok) throw new Error('resumo de prova inválido: ' + resultado.erro.motivo)
  return resultado.valor
}

type Linha = [
  id: string,
  autor: string,
  iniciais: string,
  cidade: string | null,
  data: string,
  nota: number,
  texto: string,
]

function paraAvaliacao([id, autor, iniciais, cidade, data, nota, texto]: Linha): Avaliacao {
  return umaAvaliacao({
    id,
    autor,
    iniciais,
    cidade,
    data: new Date(`${data}T00:00:00Z`),
    nota,
    texto,
  })
}

const DESTAQUES_DA_LOJA: Linha[] = [
  [
    'loja-1',
    'Cliente de Curitiba',
    'C',
    'Curitiba',
    '2026-10-01',
    5,
    'Comprei em uma segunda e chegou na quarta, dentro do prazo que o site mostrou. Pneu bem embalado e com nota fiscal.',
  ],
  [
    'loja-2',
    'Cliente de Campinas',
    'C',
    'Campinas',
    '2026-10-01',
    5,
    'Achei a medida certa pela busca e o preço em 12x saiu melhor que nas lojas da minha cidade.',
  ],
  [
    'loja-3',
    'Cliente de Joinville',
    'J',
    'Joinville',
    '2026-10-01',
    5,
    'Mandei entregar em uma oficina conveniada e já saí com os pneus montados no mesmo dia.',
  ],
  [
    'loja-4',
    'Cliente de Porto Alegre',
    'A',
    'Porto Alegre',
    '2026-10-01',
    4,
    'Tirei uma dúvida de índice de carga pelo WhatsApp antes de comprar. Atendimento rápido.',
  ],
]

const DESTAQUES_DO_3084: Linha[] = [
  [
    '3084-1',
    'Fernanda S.',
    'FS',
    'Caxias do Sul, RS',
    '2026-11-01',
    5,
    'Preço à vista com desconto no Pix compensou. Chegou em 3 dias.',
  ],
  [
    '3084-2',
    'Gustavo H.',
    'GH',
    'Sorocaba, SP',
    '2026-11-01',
    5,
    'Mandei entregar na oficina conveniada e saí de lá com os pneus montados no mesmo dia.',
  ],
  [
    '3084-3',
    'Fábio K.',
    'FK',
    'Caxias do Sul, RS',
    '2026-10-13',
    5,
    'Chegou antes do prazo e muito bem embalado. Já instalei e o carro ficou bem mais silencioso.',
  ],
  [
    '3084-4',
    'Fernanda B.',
    'FB',
    'São Paulo, SP',
    '2026-10-09',
    5,
    'Pneu de ótima qualidade. Na chuva o carro ficou muito mais firme nas curvas.',
  ],
  [
    '3084-5',
    'Juliana P.',
    'JP',
    'Pelotas, RS',
    '2026-09-22',
    5,
    'Chegou em 2 dias úteis em Porto Alegre. Pneu com lote de 2026.',
  ],
  [
    '3084-6',
    'Fernanda E.',
    'FE',
    'Ribeirão Preto, SP',
    '2026-08-05',
    5,
    'Bom custo-benefício. Não é o mais barato, mas vale cada centavo.',
  ],
]

const LISTA_DO_3084: Linha[] = [
  [
    '3084-7',
    'Rafael J.',
    'RJ',
    'Sorocaba, SP',
    '2026-08-03',
    5,
    'Troquei os quatro e o consumo de combustível caiu um pouco. Satisfeito.',
  ],
  [
    '3084-8',
    'Renata L.',
    'RL',
    'Novo Hamburgo, RS',
    '2026-08-03',
    5,
    'Já estou com 10 mil km e o desgaste está bem parelho. Boa compra.',
  ],
  [
    '3084-9',
    'Renata B.',
    'RB',
    'Caxias do Sul, RS',
    '2026-07-30',
    5,
    'Primeira vez comprando pneu pela internet e foi mais fácil do que eu imaginava.',
  ],
  [
    '3084-10',
    'Daniela V.',
    'DV',
    'Maringá, PR',
    '2026-07-14',
    5,
    'Primeira vez comprando pneu pela internet e foi mais fácil do que eu imaginava.',
  ],
  [
    '3084-11',
    'Rodrigo G.',
    'RG',
    'Maringá, PR',
    '2026-07-09',
    5,
    'Esperava um pouco mais de conforto, mas a durabilidade está ótima até agora.',
  ],
]

/** `avaliacoes-resumo.json`: nota 4,8, 12.400 avaliações, 4 destaques. */
export function umResumoDaLojaComoDaApi(): ResumoAvaliacoes {
  return umResumo({ nota: 4.8, total: 12400, destaques: DESTAQUES_DA_LOJA.map(paraAvaliacao) })
}

/** `produto-3084-avaliacoes-resumo.json`: nota 4,9, 31 avaliações, 6 destaques. */
export function umResumoDoProdutoComoDaApi(): ResumoAvaliacoes {
  return umResumo({ nota: 4.9, total: 31, destaques: DESTAQUES_DO_3084.map(paraAvaliacao) })
}

/** Os 5 itens de `produto-3084-avaliacoes.json` (a 7ª à 11ª avaliação do 3084). */
export function asAvaliacoesDoProdutoComoDaApi(): Avaliacao[] {
  return LISTA_DO_3084.map(paraAvaliacao)
}

/** `quantidade` avaliações em ordem fixa, com ids `{prefixo}-{n}`, repetindo as 11 do 3084. */
export function avaliacoesEmSequencia(
  quantidade: number,
  inicio = 1,
  prefixo = '3084',
): Avaliacao[] {
  const banco = [...DESTAQUES_DO_3084, ...LISTA_DO_3084]
  return Array.from({ length: quantidade }, (_, i) => {
    const n = inicio + i
    const [, autor, iniciais, cidade, data, nota, texto] = banco[(n - 1) % banco.length]!
    return paraAvaliacao([`${prefixo}-${n}`, autor, iniciais, cidade, data, nota, texto])
  })
}
