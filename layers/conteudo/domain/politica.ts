import { formatarNumeroDeWhatsapp, HtmlSeguro } from '#layers/shared'
import type { BlocoDeTexto, BlocoTitulo } from './bloco-de-texto'
import type { Contato } from './navegacao'
import type { PerguntaFrequente, SeoDaPagina } from './pagina-inicial'

// T-1001 · REQ-10-04, REQ-10-05, REQ-10-06, REQ-10-08 (docs/domain/conteudo.md): uma página de
// política ou de ajuda. Modelo raso, como o resto do contexto: tipo de dado imutável e funções
// puras — nada aqui altera o texto do cliente (título, blocos e contato saem como entraram).
export type Politica = {
  readonly slug: string
  /** O H1, literal (ex.: "Politica de Garantia", sem acento, como no site). */
  readonly titulo: string
  readonly rotuloMenu: string
  readonly icone: string
  /** "AAAA-MM-DD"; a tela formata com `shared/formatacao`. */
  readonly atualizadoEm: string
  readonly blocos: readonly BlocoDeTexto[]
  /** O parágrafo de contato do fim da página; `null`: vale o texto padrão. */
  readonly contato: HtmlSeguro | null
  readonly seo: SeoDaPagina
}

/** Congela a política e a lista de blocos (a ordem recebida é a ordem de exibição). */
export function criarPolitica(dados: Politica): Politica {
  return Object.freeze({ ...dados, blocos: Object.freeze([...dados.blocos]) })
}

export function temFaq(politica: Politica): boolean {
  return politica.blocos.some((bloco) => bloco.tipo === 'faq')
}

/** As perguntas de todos os blocos `faq`, na ordem (para o `FAQPage`). */
export function perguntas(politica: Politica): readonly PerguntaFrequente[] {
  return politica.blocos.flatMap((bloco) => (bloco.tipo === 'faq' ? bloco.itens : []))
}

export type NivelDasPerguntas = 2 | 3 | 4

/** REQ-10-06: as perguntas do `faq` no índice `indice` ficam um nível abaixo do último `titulo`
 *  anterior — H2 sem título antes, H3 depois de um H2 —, para nenhum nível ser pulado. Só olha
 *  os blocos: `BlocosDeTexto` usa a mesma regra com `{ blocos }`. */
export function nivelDasPerguntas(
  politica: Pick<Politica, 'blocos'>,
  indice: number,
): NivelDasPerguntas {
  const anteriores = politica.blocos.slice(0, indice)
  const ultimoTitulo = anteriores.findLast((bloco): bloco is BlocoTitulo => bloco.tipo === 'titulo')
  if (!ultimoTitulo) return 2
  return ultimoTitulo.nivel === 2 ? 3 : 4
}

export type ContatoPadrao = Pick<Contato, 'email' | 'telefone' | 'whatsapp'>

function escapar(texto: string): string {
  return texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/** REQ-10-08: o contato da própria política; sem ele, o texto padrão do protótipo com os contatos
 *  da navegação; sem os dois, nada. O horário é fixo (Pendências do módulo 10). Os dados da
 *  navegação são escapados: o resultado é texto puro, sempre aceito pela lista branca. */
export function textoDeContato(
  politica: Politica,
  contatoPadrao: ContatoPadrao | null,
): HtmlSeguro | null {
  if (politica.contato) return politica.contato
  if (!contatoPadrao) return null

  const texto =
    'Caso tenha alguma dúvida, nossa equipe está à disposição para atender de Segunda-Feira à ' +
    'Sexta-Feira das 08:00 às 17:45 horas através do e-mail ' +
    `${contatoPadrao.email}, telefone ${contatoPadrao.telefone} ou WhatsApp ` +
    `${formatarNumeroDeWhatsapp(contatoPadrao.whatsapp)}.`
  const seguro = HtmlSeguro.criar(escapar(texto))
  return seguro.ok ? seguro.valor : null
}
