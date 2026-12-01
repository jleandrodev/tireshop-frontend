import { HtmlSeguro, Imagem, type Result } from '#layers/shared'
import type {
  ArtigoDoBlog,
  Banner,
  Destaque,
  PaginaInicial,
  PerguntaFrequente,
} from '../pagina-inicial'

// T-0901 (docs/testing.md, "Fábricas"): a Home de `docs/api/examples/home.json` — 3 banners, 4
// benefícios, 2 opções de entrega, 4 itens de segurança, 3 artigos e 6 perguntas —, com os textos
// longos (texto de apoio e respostas) encurtados. Os testes de `ui/` usam esta fábrica (nunca o
// adaptador: `ui/` não importa `adapters/`, nem em teste).
function valor<T, E>(resultado: Result<T, E>): T {
  if (!resultado.ok) throw new Error(`umaPaginaInicial: ${JSON.stringify(resultado.erro)}`)
  return resultado.valor
}

function imagem(src: string, largura: number, altura: number, alt: string): Imagem {
  return valor(Imagem.de({ src, largura, altura, alt }))
}

function html(texto: string): HtmlSeguro {
  return valor(HtmlSeguro.criar(texto))
}

function banner(
  id: string,
  titulo: string,
  texto: string,
  chamada: string,
  href: string | null,
  alt: string,
): Banner {
  return {
    id,
    titulo,
    texto,
    chamada,
    href,
    imagens: {
      computador: imagem(`/img/banners/${id}-c@2x.webp`, 1440, 320, alt),
      celular: imagem(`/img/banners/${id}-m@2x.webp`, 390, 290, alt),
    },
  }
}

export function osBannersDaHome(): Banner[] {
  return [
    banner(
      'ofertas-aro',
      'Ofertas em pneus aro 17 a 22',
      'Pneus para carros, SUVs e pick-ups com preço de promoção.',
      'Ver ofertas',
      '/#ofertas',
      'Ofertas em pneus aro 17 a 22. Pneus para carros, SUVs e pick-ups com preço de promoção.',
    ),
    banner(
      'frete-gratis',
      'Frete grátis acima de R$ 1.000 no Sul e Sudeste',
      'Em milhares de pneus. A regra de cada produto aparece na página dele.',
      'Ver pneus com frete grátis',
      '/#ofertas',
      'Frete grátis acima de R$ 1.000 no Sul e Sudeste. Em milhares de pneus. A regra de cada produto aparece na página dele.',
    ),
    banner(
      'lojas',
      'Desde 2001 vendendo pneus. Com cinco lojas para você conferir.',
      'Curitiba, Joinville, Novo Hamburgo, São Paulo e Ribeirão Preto.',
      'Conhecer as lojas',
      '/lojas',
      'Desde 2001 vendendo pneus. Com cinco lojas para você conferir.. Curitiba, Joinville, Novo Hamburgo, São Paulo e Ribeirão Preto.',
    ),
  ]
}

export function osBeneficiosDaHome(): Destaque[] {
  return [
    {
      icone: 'pix',
      titulo: '5% de desconto à vista',
      texto: 'No Pix, no boleto ou em 1x no cartão.',
    },
    { icone: 'cartao', titulo: 'Até 12x sem juros', texto: 'No cartão de crédito.' },
    {
      icone: 'frete',
      titulo: 'Promo Frete Grátis',
      texto: 'Acima de R$ 1.000 para Sul e Sudeste.',
    },
    {
      icone: 'brasil',
      titulo: 'Entrega em todo o Brasil',
      texto: 'No seu endereço ou em uma oficina conveniada.',
    },
  ]
}

export function osItensDeSeguranca(): Destaque[] {
  return [
    {
      icone: 'nota',
      titulo: 'Nota fiscal e termo de garantia',
      texto: 'Em PDF, na área Meus Pedidos.',
    },
    {
      icone: 'rastreio',
      titulo: 'Rastreio do pedido',
      texto: 'Acompanhe cada etapa até a entrega.',
    },
    {
      icone: 'whatsapp',
      titulo: 'Atendimento no WhatsApp',
      texto: 'Gente de verdade para tirar dúvidas antes de comprar.',
    },
    { icone: 'cadeado', titulo: 'Compra protegida', texto: 'Pagamento com análise antifraude.' },
  ]
}

function artigo(
  slug: string,
  titulo: string,
  resumo: string,
  data: string,
  arquivo: string,
): ArtigoDoBlog {
  return {
    titulo,
    resumo,
    categoria: 'Pneus',
    data,
    href: `https://www.tireshop.com.br/Blog/${slug}`,
    imagem: imagem(`/img/blog/${arquivo}-640.webp`, 640, 385, ''),
  }
}

export function osArtigosDaHome(): ArtigoDoBlog[] {
  return [
    artigo(
      'pneu-ressecado',
      'Pneu ressecado: causas, riscos e como identificar',
      'Como reconhecer o ressecamento, por que ele é perigoso e o que fazer quando aparece.',
      '2026-09-08',
      'pneu-ressecado',
    ),
    artigo(
      'pneus-at-ht-e-mt-diferencas-para-suv-ou-pick-up',
      'Pneus A/T, H/T e M/T: diferenças para SUV ou pick-up',
      'Asfalto, terra ou lama: qual desenho de pneu combina com o uso do seu SUV ou da sua picape.',
      '2026-08-03',
      'pneus-at-ht-mt',
    ),
    artigo(
      'rodizio-de-pneus',
      'Rodízio de pneus: o que é, para que serve e quando fazer',
      'Como o rodízio evita o desgaste irregular e ajuda a economizar combustível.',
      '2026-07-27',
      'rodizio-de-pneus',
    ),
  ]
}

const PERGUNTAS: readonly [string, string][] = [
  [
    'Quais são os diferenciais da TireShop no mercado de pneus online?',
    '<p>Entre os maiores diferenciais da TireShop está o estoque 100% próprio, com <strong>marcas difíceis de achar</strong>.</p>',
  ],
  [
    'Como saber quando trocar os pneus do carro?',
    '<p>É fundamental avaliar periodicamente os sulcos de desgaste (TWI) na banda de rodagem.</p>',
  ],
  [
    'Como a TireShop garante a qualidade e segurança dos seus pneus?',
    '<p>Desde 2001, a TireShop mantém rigoroso controle sobre a qualidade dos pneus comercializados.</p>',
  ],
  [
    'Como escolher o tipo e a medida correta?',
    '<p>A maneira mais segura é verificar o manual do proprietário ou a lateral dos pneus atuais.</p>',
  ],
  [
    'Onde encontrar pneus em promoção e com preço justo?',
    '<p>A TireShop disponibiliza<a href="https://www.tireshop.com.br/1/1/PromocaoEspecial"> ofertas de pneus </a>durante todo o ano.</p>',
  ],
  [
    'O que fazer se o pneu comprado online não servir ou der problema?',
    '<p>Nosso atendimento orienta sobre a troca ou a devolução conforme as políticas vigentes.</p>',
  ],
]

export function asPerguntasDaHome(): PerguntaFrequente[] {
  return PERGUNTAS.map(([pergunta, resposta]) => ({ pergunta, resposta: html(resposta) }))
}

export function umaPaginaInicial(sobrescritas: Partial<PaginaInicial> = {}): PaginaInicial {
  return {
    banners: osBannersDaHome(),
    beneficios: osBeneficiosDaHome(),
    entrega: [
      {
        titulo: 'No seu endereço',
        texto: 'Calcule o frete pelo CEP na página do pneu. O prazo aparece em dias úteis.',
      },
      {
        titulo: 'Em uma oficina conveniada',
        texto: 'Receba direto em uma oficina parceira perto de você.',
      },
    ],
    seguranca: osItensDeSeguranca(),
    blog: osArtigosDaHome(),
    textoApoio: {
      titulo: 'Loja de pneus TireShop: referência em confiança e variedade desde 2001',
      html: html(
        '<p>Seja bem-vindo à TireShop, sua loja de pneus online.</p><h2>Principais tipos de pneus em nosso portfólio</h2><ul><li><a href="#departamentos">Pneus para carros</a>: uso urbano e rodoviário.</li></ul>',
      ),
    },
    faq: asPerguntasDaHome(),
    seo: {
      titulo: 'TireShop: pneus novos com nota fiscal e garantia, em até 12x sem juros',
      descricao:
        'Pneus para carros, SUVs, pick-ups, vans e caminhões. 5% de desconto à vista, 12x sem juros e frete grátis para o Sul e o Sudeste acima de R$ 1.000.',
    },
    ...sobrescritas,
  }
}
