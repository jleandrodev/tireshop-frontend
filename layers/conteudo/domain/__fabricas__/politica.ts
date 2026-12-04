import { HtmlSeguro, Imagem, type Result } from '#layers/shared'
import type {
  BlocoAviso,
  BlocoFaq,
  BlocoImagem,
  BlocoLista,
  BlocoParagrafo,
  BlocoPassos,
  BlocoTitulo,
  NivelDeTitulo,
} from '../bloco-de-texto'
import type { ResumoDePolitica } from '../menu-de-politicas'
import type { PerguntaFrequente } from '../pagina-inicial'
import { criarPolitica, type Politica } from '../politica'

// T-1001 (docs/testing.md, "Fábricas"): as políticas de `docs/api/examples/politica-*.json` e
// `politicas.json`, no modelo do domínio. Trocas e Devoluções vem com os 9 blocos literais;
// Perguntas Frequentes, com as 17 perguntas (respostas encurtadas). Os testes de `ui/` usam esta
// fábrica (nunca o adaptador: `ui/` não importa `adapters/`, nem em teste).
function valor<T, E>(resultado: Result<T, E>): T {
  if (!resultado.ok) throw new Error(`fábrica de política: ${JSON.stringify(resultado.erro)}`)
  return resultado.valor
}

export function umHtml(texto: string): HtmlSeguro {
  return valor(HtmlSeguro.criar(texto))
}

export const umBloco = {
  paragrafo: (texto: string): BlocoParagrafo => ({ tipo: 'paragrafo', html: umHtml(texto) }),
  titulo: (nivel: NivelDeTitulo, texto: string): BlocoTitulo => ({ tipo: 'titulo', nivel, texto }),
  lista: (itens: readonly string[]): BlocoLista => ({ tipo: 'lista', itens: itens.map(umHtml) }),
  passos: (itens: readonly string[]): BlocoPassos => ({ tipo: 'passos', itens: itens.map(umHtml) }),
  aviso: (texto: string): BlocoAviso => ({ tipo: 'aviso', html: umHtml(texto) }),
  faq: (itens: readonly PerguntaFrequente[]): BlocoFaq => ({ tipo: 'faq', itens }),
  imagem: (legenda: string | null = null): BlocoImagem => ({
    tipo: 'imagem',
    imagem: valor(Imagem.de({ src: '/img/x.webp', largura: 800, altura: 450, alt: 'Pneu' })),
    legenda,
  }),
}

export const CONTATO_DE_TROCAS =
  'Caso tenha alguma dúvida, nossa equipe está à disposição para atender de Segunda-Feira à Sexta-Feira das 08:00 às 17:45 horas através do e-mail contato@tireshop.com.br, telefone 41-3317-2251 ou Whatsapp 41-3317-2251.'

/** `politica-trocas-e-devolucoes.json`: 3 parágrafos, 2 avisos, 3 títulos H2 e 4 passos. */
export function umaPolitica(sobrescritas: Partial<Politica> = {}): Politica {
  return criarPolitica({
    slug: 'trocas-e-devolucoes',
    titulo: 'Política de trocas e devoluções TireShop: Saiba como funciona',
    rotuloMenu: 'Trocas e Devoluções',
    icone: 'package',
    atualizadoEm: '2026-11-04',
    blocos: [
      umBloco.paragrafo(
        'Caso tenha comprado o produto e ele precise ser trocado ou devolvido, por não ser exatamente o que queria, estar em desacordo com a compra realizada ou por ter comprado o produto errado, entre em contato conosco por e-mail <strong>contato@tireshop.com.br</strong>, informando o <strong>número do Pedido</strong> ou a <strong>NF de compra,</strong> relatando o <strong>motivo</strong> da necessidade de troca ou devolução.',
      ),
      umBloco.aviso(
        'O Prazo para realização da troca ou devolução é de 7 dias, a partir do recebimento da mercadoria.',
      ),
      umBloco.aviso(
        'Para que o produto seja trocado ou devolvido, é necessário que esteja em perfeito estado, sem ter sido aplicado no veículo, com todos os seus componentes e com a embalagem em perfeitas condições, quando o produto tiver embalagem.',
      ),
      umBloco.titulo(2, 'Procedimentos de troca e devolução'),
      umBloco.passos([
        'Envie um e-mail para contato@tireshop.com.br, informando o motivo da troca ou devolução, com o número do Pedido ou Nota Fiscal de compra e pelo menos três imagens dos produtos com suas etiquetas. No prazo de 7 dias à partir do recebimento do produto.',
        'Solicitaremos a coleta do produto no mesmo endereço de entrega, em horário comercial, pela mesma transportadora que fez a entrega.',
        'Assim que o produto estiver em nossas mãos, vamos verificar no mesmo dia que chegar e entrar em contato com o cliente, autorizando ou não a troca ou devolução do produto.',
        'Se for uma devolução, devolveremos o dinheiro ou cancelaremos a compra junto ao seu Cartão de crédito. Se for uma troca, informaremos o valor faltante para realizar a troca, ou devolveremos a diferença se o valor for inferior ao comprado inicialmente.',
      ]),
      umBloco.titulo(2, 'Devolução de compra realizada no cartão de crédito'),
      umBloco.paragrafo(
        'Solicitaremos o Estorno para sua operadora de Cartão, cada operadora possui um prazo para realizar essa operação, com isso a operação será cancelada, caso parcelas já tenham sido pagas, a operadora irá estornar o valor na próxima fatura.',
      ),
      umBloco.titulo(2, 'Devolução de compra realizada por Boleto'),
      umBloco.paragrafo(
        'Solicitaremos o número de uma Conta do responsável pela compra, <strong>a conta deve ser no mesmo CPF do comprador</strong>, para que possa ser realizada a devolução do dinheiro.',
      ),
    ],
    contato: umHtml(CONTATO_DE_TROCAS),
    seo: {
      titulo: 'Trocas e Devoluções | Ajuda | TireShop',
      descricao: 'Política de Trocas e Devoluções da TireShop | Saiba mais',
    },
    ...sobrescritas,
  })
}

const PERGUNTAS_FREQUENTES: readonly string[] = [
  'TireShop tem loja física?',
  'É possível realizar a troca ou devolução dos pneus?',
  'Como posso rastrear meu pedido?',
  'Não recebi meu pedido. E agora?',
  'Como entrar em contato com a TireShop?',
  'Quais tipos de pneus estão disponíveis na TireShop?',
  'Como saber o tamanho do pneu ideal para o meu veículo?',
  'Os pneus vendidos pela TireShop têm garantia?',
  'A TireShop realiza entregas para todo o Brasil?',
  'Quais formas de pagamento a TireShop aceita?',
  'O que fazer se meu pneu apresentar defeito?',
  'O que significa o índice de carga e velocidade do pneu?',
  'Os pneus para competição são diferentes dos pneus comuns?',
  'Quais cuidados devo ter ao trocar os pneus do meu veículo?',
  'Como sei se preciso substituir os pneus do meu carro?',
  'Quais marcas a TireShop trabalha?',
  'Comprei o pneu errado, como devo proceder?',
]

export function asPerguntasFrequentes(): PerguntaFrequente[] {
  return PERGUNTAS_FREQUENTES.map((pergunta, indice) => ({
    pergunta,
    resposta:
      indice === 0
        ? umHtml(
            '<p>Sim, a TireShop possui lojas físicas. Para encontrar a loja mais próxima de você, basta acessar nossa <a href="https://www.tireshop.com.br/LojasFisicas">página de Lojas Físicas</a>.</p>',
          )
        : umHtml(`<p>Resposta ${indice + 1}.</p>`),
  }))
}

/** `politica-perguntas-frequentes.json`: um bloco `faq` de 17 perguntas, sem contato próprio. */
export function umaPoliticaDePerguntasFrequentes(): Politica {
  return umaPolitica({
    slug: 'perguntas-frequentes',
    titulo: 'Perguntas Frequentes',
    rotuloMenu: 'Perguntas Frequentes',
    icone: 'message-circle',
    blocos: [umBloco.faq(asPerguntasFrequentes())],
    contato: null,
    seo: {
      titulo: 'Perguntas Frequentes | Ajuda | TireShop',
      descricao: 'FAQ TireShop | Perguntas Frequentes e Dúvidas',
    },
  })
}

/** `politicas.json`: os 8 itens do menu, na ordem do contrato. */
export function osResumosDePoliticas(): ResumoDePolitica[] {
  return [
    { slug: 'prazo-de-entrega', rotuloMenu: 'Prazo de Entrega', icone: 'truck' },
    { slug: 'formas-de-pagamento', rotuloMenu: 'Formas de Pagamento', icone: 'credit-card' },
    { slug: 'garantia', rotuloMenu: 'Política de Garantia', icone: 'shield-check' },
    { slug: 'trocas-e-devolucoes', rotuloMenu: 'Trocas e Devoluções', icone: 'package' },
    { slug: 'seguranca-e-privacidade', rotuloMenu: 'Segurança e Privacidade', icone: 'lock' },
    { slug: 'privacidade', rotuloMenu: 'Política de Privacidade', icone: 'file-text' },
    { slug: 'como-comprar', rotuloMenu: 'Como Comprar', icone: 'shopping-cart' },
    { slug: 'perguntas-frequentes', rotuloMenu: 'Perguntas Frequentes', icone: 'message-circle' },
  ]
}

/** `garantia` de `_base/politicas.json`: o título sem acento, como no site (CA-10-06). */
export function umaPoliticaDeGarantia(): Politica {
  return umaPolitica({
    slug: 'garantia',
    titulo: 'Politica de Garantia',
    rotuloMenu: 'Política de Garantia',
    icone: 'shield-check',
    blocos: [
      umBloco.paragrafo(
        'Caso o produto apresente defeito de fabricação, o cliente deverá entrar em contato conosco através do e-mail <strong>contato@tireshop.com.br</strong>, informando a <strong>reclamação</strong> e <strong>número da NF.</strong>',
      ),
      umBloco.aviso('A TireShop.com.br dará auxílio e suporte para o cliente junto ao fabricante.'),
    ],
    seo: {
      titulo: 'Política de Garantia | Ajuda | TireShop',
      descricao: 'Política de Garantia da TireShop | Saiba tudo sobre!',
    },
  })
}
