import { Dinheiro, HtmlSeguro, Imagem } from '#layers/shared'
import { Preco, type ProdutoResumo } from '#layers/catalogo'
import { criarBannerLoja, type BannerLoja, type DestinoDoBanner } from '../banner-loja'
import { Contato } from '../contato'
import { Endereco } from '../endereco'
import type { GrupoDeMarcas, TipoDeGrupoDeMarcas } from '../grupo-de-marcas'
import { Horario } from '../horario'
import { HubDeLojas, type DadosDoHubDeLojas } from '../hub-de-lojas'
import { Loja, type DadosDaLoja } from '../loja'
import { LojaResumo, type DadosDaLojaResumo } from '../loja-resumo'
import type { PerguntaDaLoja } from '../textos-da-loja'

// T-1203/T-1204 (docs/testing.md, "Fábricas"): espelhos de `mocks/fixtures/lojas.json` (o hub,
// com as 5 lojas na ordem da API) e de `mocks/fixtures/loja-curitiba.json` (a loja completa), para
// os testes de domínio, de aplicação e de `ui/` (que não podem passar pelo mapper, que é de
// `adapters/`). Os textos longos (texto de apoio, texto dos serviços) estão encurtados; os números,
// os nomes, os contatos e as contagens são os da fixture. Gerado a partir das fixtures; se elas
// mudarem, atualize aqui também.
function valor<T>(resultado: { ok: true; valor: T } | { ok: false; erro: unknown }): T {
  if (!resultado.ok) throw new Error(`fábrica de Loja: ${JSON.stringify(resultado.erro)}`)
  return resultado.valor
}

type ImagemDaFixture = { src: string; largura: number; altura: number; alt: string }

function imagem(dados: ImagemDaFixture): Imagem {
  return valor(Imagem.de(dados))
}

function html(texto: string): HtmlSeguro {
  return valor(HtmlSeguro.criar(texto))
}

function perguntas(itens: readonly { pergunta: string; respostaHtml: string }[]): PerguntaDaLoja[] {
  return itens.map((item) => ({ pergunta: item.pergunta, resposta: html(item.respostaHtml) }))
}

function dinheiro(centavos: number): Dinheiro {
  return valor(Dinheiro.deCentavos(centavos))
}

type LojaResumoDaFixture = {
  slug: string
  cidade: string
  uf: string
  nome: string
  endereco: { logradouro: string; cidade: string; uf: string }
  horario: string[]
  telefone: string
  whatsapp: string[]
  foto: ImagemDaFixture
  servicosResumo: string[]
  agendamentoUrl: string | null
  mapaUrl: string
}
const LOJAS_DO_HUB: LojaResumoDaFixture[] = [
  {
    slug: 'novo-hamburgo',
    cidade: 'Novo Hamburgo',
    uf: 'RS',
    nome: 'TireShop Autocenter Novo Hamburgo',
    endereco: { logradouro: 'Rua Coronel Frederico Linck, 88', cidade: 'Novo Hamburgo', uf: 'RS' },
    horario: ['Segunda a Sexta das 08:00 às 18:00', 'Sábado das 08:00 às 12:00'],
    telefone: '(51) 3593-8888',
    whatsapp: ['555135938888'],
    foto: {
      src: '/img/lojas/novo-hamburgo/fachada.webp',
      largura: 525,
      altura: 241,
      alt: 'Fachada da TireShop Novo Hamburgo',
    },
    servicosResumo: [
      'Pneus',
      'Freios',
      'Suspensão',
      'Amortecedores',
      'Molas',
      'Troca de Óleo e Filtros',
      'Regulagem de Faróis',
      'Limpeza de Ar Condicionado',
      'Conserto e Pintura de Rodas',
      'Alinhamento e Balanceamento',
      'Calibragem com Nitrogênio',
    ],
    agendamentoUrl: 'https://www.tireshop.com.br/Lojas/NovoHamburgo/Agendamento',
    mapaUrl: 'https://goo.gl/ycBei9',
  },
  {
    slug: 'joinville',
    cidade: 'Joinville',
    uf: 'SC',
    nome: 'TireShop Autocenter Joinville',
    endereco: {
      logradouro: 'Rua Dr. João Colin, 3033 - Santo Antônio',
      cidade: 'Joinville',
      uf: 'SC',
    },
    horario: ['Segunda a Sexta das 08:00 às 18:00', 'Sábado das 08:00 às 12:00'],
    telefone: '(47) 3028-4433',
    whatsapp: ['554799320955'],
    foto: {
      src: '/img/lojas/joinville/fachada.webp',
      largura: 525,
      altura: 241,
      alt: 'Fachada da TireShop Joinville',
    },
    servicosResumo: [
      'Pneus',
      'Freios',
      'Suspensão',
      'Correia Dentada',
      'Embreagem',
      'Bateria',
      'Palhetas',
      'Regulagem de Faróis',
      'Higienização de Ar Condicionado',
      'Troca de Óleo e Filtros',
      'Conserto e Personalização de Rodas',
      'Alinhamento e Balanceamento',
    ],
    agendamentoUrl: null,
    mapaUrl: 'https://goo.gl/maps/fguje1yKAVA2',
  },
  {
    slug: 'curitiba',
    cidade: 'Curitiba',
    uf: 'PR',
    nome: 'TireShop Autocenter Curitiba',
    endereco: { logradouro: 'Rua Westphalen, 2880', cidade: 'Curitiba', uf: 'PR' },
    horario: ['Segunda a Sexta das 08:00 às 18:00', 'Sábado das 08:00 às 12:00'],
    telefone: '(41) 3333-1777',
    whatsapp: ['5541984816579', '5541991558619'],
    foto: {
      src: '/img/lojas/curitiba/fachada.webp',
      largura: 525,
      altura: 241,
      alt: 'Fachada da TireShop Curitiba',
    },
    servicosResumo: [
      'Pneus',
      'Rodas',
      'Molas',
      'Abafadores',
      'Geometria',
      'Balanceamento',
      'Alinhamento',
      'Suspensão',
      'Freios e Recuperação/personalização de rodas.',
    ],
    agendamentoUrl: null,
    mapaUrl: 'https://goo.gl/maps/JVwDw5Xw4fx',
  },
  {
    slug: 'sao-paulo',
    cidade: 'São Paulo',
    uf: 'SP',
    nome: 'TireShop Autocenter São Paulo',
    endereco: {
      logradouro: 'Av. Odilon Egydio do Amaral Souza, 280',
      cidade: 'São Paulo',
      uf: 'SP',
    },
    horario: ['Segunda a Sexta das 08:30 às 17:30', 'Sábado das 08:30 às 12:30'],
    telefone: '(11) 2619.0748',
    whatsapp: ['551126190748', '5511947209397'],
    foto: {
      src: '/img/lojas/sao-paulo/fachada.webp',
      largura: 525,
      altura: 233,
      alt: 'Fachada da TireShop São Paulo',
    },
    servicosResumo: [
      'Pneus',
      'Alinhamento 3D / Geometria 3D',
      'Balanceamento Computadorizado',
      'Conserto Rodas',
      'Restauração de Rodas',
      'Calibragem com Nitrogênio',
      'Conserto Pneus',
      'Montagem e desmontagem pneus para carros Blindado',
      'Freios / Retifica de discos',
      'Suspensão',
      'Molas Esportivas (Eibach)',
      'Higienização Ar Condicionado (ozônio)',
      'Óleo de motores e filtros em geral',
      'Revisão Básica',
      'Lavagem',
      'Estética Automotiva',
      'Pintura de pinças de freio',
      'Serviços de Leva e Traz (plataforma/guincho)',
      'Diagnostico Sensor Pressão Pneus (TPMS)',
    ],
    agendamentoUrl: null,
    mapaUrl: 'https://goo.gl/maps/MYk1DVAVveH2',
  },
  {
    slug: 'ribeirao-preto',
    cidade: 'Ribeirão Preto',
    uf: 'SP',
    nome: 'TireShop Autocenter Ribeirão Preto',
    endereco: {
      logradouro: 'R. Florêncio de Abreu, 1587 -Vila Seixas',
      cidade: 'Ribeirão Preto',
      uf: 'SP',
    },
    horario: ['Segunda a Sexta das 08:00 às 18:00', 'Sábado das 08:00 às 13:00'],
    telefone: '(16) 3771-0852',
    whatsapp: ['5516996382628'],
    foto: {
      src: '/img/lojas/ribeirao-preto/fachada.webp',
      largura: 525,
      altura: 241,
      alt: 'Fachada da TireShop Ribeirão Preto',
    },
    servicosResumo: [
      'Alinhamento',
      'Balanceamento',
      'Rodízio de pneus',
      'Check up preventivo',
      'Suspensão',
      'Freios',
      'Troca de óleo',
      'Substituição de filtros',
      'Conserto de rodas',
      'Palhetas',
      'Higienização do ar condicionado',
    ],
    agendamentoUrl: 'https://www.tireshop.com.br/Lojas/RibeiraoPreto/Agendamento',
    mapaUrl: 'https://goo.gl/maps/wwJ7PnCHM56XmA3w8',
  },
]
const FAQ_DO_HUB = [
  {
    pergunta: 'Onde estão localizadas as lojas físicas TireShop?',
    respostaHtml:
      '<p>As lojas físicas TireShop estão presentes em Curitiba, São Paulo, Ribeirão Preto, Novo Hamburgo e Joinville. Consulte sempre a página de Lojas Físicas TireShop para<strong> informações atualizadas sobre horários de atendimento e os serviços disponíveis</strong>.</p>',
  },
  {
    pergunta: 'Como funciona o atendimento nas lojas físicas TireShop?',
    respostaHtml:
      '<p>O atendimento pode ser por ordem de chegada ou por agendamento prévio, dependendo do serviço. Para revisões ou manutenções mais complexas, recomendamos agendar para garantir comodidade.</p>',
  },
  {
    pergunta: 'Quais serviços estão disponíveis nas lojas físicas TireShop?',
    respostaHtml:
      '<p>Além da venda de pneus, todas as unidades oferecem alinhamento, balanceamento, geometria, troca de óleo, freios, suspensão, higienização de ar-condicionado, personalização de rodas, diagnóstico digital, revisão básica e, em algumas cidades, montagem e serviços especiais para carros blindados.</p>',
  },
  {
    pergunta: 'Quais marcas de pneus posso encontrar nas lojas TireShop?',
    respostaHtml:
      '<p>Trabalhamos com as principais marcas em nossa loja online: Michelin, Pirelli, Bridgestone, Goodyear, Continental, Firestone, Fortune, Yokohama, Prinx e outras exclusividades. Isso proporciona ampla escolha para todos os perfis de uso e veículos.</p>',
  },
  {
    pergunta: 'Posso comprar online e retirar na loja física?',
    respostaHtml:
      '<p>Sim, ao comprar pneus no site da TireShop, o cliente pode escolher como montar os pneus, inclusive optando pelas lojas físicas que funcionam como pontos de montagem e serviços automotivos especializados. Isso<strong> une a facilidade da compra online com a segurança e a qualidade do atendimento presencial</strong> oferecido pelas unidades TireShop.</p>',
  },
  {
    pergunta: 'Quais são as opções de pagamento nas lojas físicas TireShop?',
    respostaHtml:
      '<p>Aceitamos cartões de crédito, débito e parcelamento em até 10x sem juros no cartão em todas as unidades. Verifique condições especiais de acordo com campanhas regionais.</p>',
  },
  {
    pergunta: 'Os preços praticados nas lojas físicas TireShop são os mesmos do site?',
    respostaHtml:
      '<p>Os preços do site TireShop são exclusivos para o e-commerce, focando em oferecer condições competitivas e transparentes online. As lojas físicas têm sua própria dinâmica de preço, pois oferecem serviços adicionais que complementam a experiência, destacando a praticidade e qualidade no atendimento presencial.</p>',
  },
  {
    pergunta: 'Qual é o grande diferencial das lojas físicas TireShop?',
    respostaHtml:
      '<p>Além da exclusividade em estoque, pagamento facilitado e retirada rápida, as lojas físicas TireShop oferecem variedade de marcas, atendimento especializado e uma experiência que une tecnologia, transparência e tradição regional em autocenter.<br/><br/>Agora que você conhece todos os benefícios das lojas físicas TireShop, aproveite para explorar nossas subcategorias de pneus, conferir <a href="https://www.tireshop.com.br/1/1/PromocaoEspecial" rel="noopener">produtos em oferta</a> ou agendar sua visita presencial.<strong> Conte sempre com a competência TireShop para cuidar do seu veículo!</strong></p>',
  },
]

function dadosDaLojaResumo(loja: LojaResumoDaFixture): DadosDaLojaResumo {
  return {
    slug: loja.slug,
    cidade: loja.cidade,
    uf: loja.uf,
    nome: loja.nome,
    endereco: valor(Endereco.criar(loja.endereco)),
    horario: valor(Horario.criar(loja.horario)),
    contato: valor(Contato.criar({ telefone: loja.telefone, whatsapp: loja.whatsapp })),
    foto: imagem(loja.foto),
    servicos: loja.servicosResumo,
    agendamentoUrl: loja.agendamentoUrl ?? undefined,
    mapaUrl: loja.mapaUrl,
  }
}

export type SlugDeLoja = 'novo-hamburgo' | 'joinville' | 'curitiba' | 'sao-paulo' | 'ribeirao-preto'

/** A loja como vem em `GET /lojas` (Curitiba, por padrão), com sobrescritas. */
export function umaLojaResumo(
  sobrescritas: Partial<DadosDaLojaResumo> = {},
  slug: SlugDeLoja = 'curitiba',
): LojaResumo {
  const loja = LOJAS_DO_HUB.find((item) => item.slug === slug)
  if (!loja) throw new Error(`umaLojaResumo: loja ${slug} não está no hub`)
  return valor(LojaResumo.criar({ ...dadosDaLojaResumo(loja), ...sobrescritas }))
}

/** As 5 lojas do hub, na ordem da API (Novo Hamburgo primeiro, Ribeirão Preto por último). */
export function asLojasDoHub(): LojaResumo[] {
  return LOJAS_DO_HUB.map((loja) => valor(LojaResumo.criar(dadosDaLojaResumo(loja))))
}

/** O hub de `GET /lojas`: 5 lojas, 8 perguntas e o texto de apoio (que começa por um h2). */
export function umHubDeLojas(sobrescritas: Partial<DadosDoHubDeLojas> = {}): HubDeLojas {
  return HubDeLojas.de({
    titulo: 'Lojas físicas TireShop: pneus e serviços automotivos',
    intro:
      'A TireShop tem 5 lojas físicas. Cada uma é um autocenter completo: pneus com instalação na hora, alinhamento, balanceamento, freios e suspensão.',
    lojas: asLojasDoHub(),
    textoApoio: {
      titulo: null,
      html: html(
        '<h2>Lojas físicas TireShop: pneus e soluções automotivas presenciais</h2><p>Se você busca onde comprar pneus com confiança e atendimento personalizado, as lojas físicas TireShop são a escolha ideal. Presente em cidades estratégicas como Curitiba, Joinville, Ribeirão Preto, São Paulo e Novo Hamburgo, cada unidade é um autocenter completo, reunindo ampla seleção de pneus, rodas e serviços para todas as necessidades do seu veículo.</p>',
      ),
    },
    faq: perguntas(FAQ_DO_HUB),
    seo: {
      titulo: 'Lojas Físicas TireShop: Pneus e Serviços Automotivos',
      descricao:
        'Conheça as lojas físicas TireShop e garanta pneus premium com montagem profissional: parcele em 12x e aproveite serviços de autocenter. Visite-nos!',
    },
    ...sobrescritas,
  })
}

function umBanner(imagemDoBanner: ImagemDaFixture, destino: DestinoDoBanner): BannerLoja {
  return valor(criarBannerLoja({ imagem: imagem(imagemDoBanner), destino }))
}

function umProdutoDaVitrine(dados: {
  id: string
  slug: string
  nome: string
  marca: { slug: string; nome: string }
  medida: string
  imagem: ImagemDaFixture
  total: number
  parcelas: number
  valorParcela: number
  aVista: number
  descontoPercentual: number
  nota: number
  totalAvaliacoes: number
}): ProdutoResumo {
  return {
    id: dados.id,
    slug: dados.slug,
    nome: dados.nome,
    marca: dados.marca,
    medida: { rotulo: dados.medida },
    imagem: imagem(dados.imagem),
    disponibilidade: 'em_estoque',
    promocao: true,
    tem360: false,
    preco: valor(
      Preco.de({
        parcelado: {
          total: dinheiro(dados.total),
          parcelas: dados.parcelas,
          valorParcela: dinheiro(dados.valorParcela),
        },
        aVista: { valor: dinheiro(dados.aVista), descontoPercentual: dados.descontoPercentual },
      }),
    ),
    nota: dados.nota,
    totalAvaliacoes: dados.totalAvaliacoes,
  }
}

function umGrupoDeMarcas(
  grupo: TipoDeGrupoDeMarcas,
  rotulo: string,
  marcas: readonly { nome: string; logo: ImagemDaFixture }[],
): GrupoDeMarcas {
  return {
    grupo,
    rotulo,
    marcas: marcas.map((marca) => ({ nome: marca.nome, logo: imagem(marca.logo) })),
  }
}

const CURITIBA = {
  slug: 'curitiba',
  cidade: 'Curitiba',
  uf: 'PR',
  nome: 'TireShop Autocenter Curitiba',
  endereco: { logradouro: 'Rua Westphalen, 2880', cidade: 'Curitiba', uf: 'PR' },
  horario: ['Segunda a Sexta das 08:00 às 18:00', 'Sábado das 08:00 às 12:00'],
  telefone: '(41) 3333-1777',
  whatsapp: ['5541984816579', '5541991558619'],
  foto: {
    src: '/img/lojas/curitiba/fachada.webp',
    largura: 525,
    altura: 241,
    alt: 'Fachada da TireShop Curitiba',
  },
  servicosResumo: [
    'Pneus',
    'Rodas',
    'Molas',
    'Abafadores',
    'Geometria',
    'Balanceamento',
    'Alinhamento',
    'Suspensão',
    'Freios e Recuperação/personalização de rodas.',
  ],
  mapaUrl: 'https://goo.gl/maps/JVwDw5Xw4fx',
  apresentacao:
    'O autocenter TireShop de Curitiba está pronta para atendê-lo! Nossa empresa está te esperando com promoções especiais. Confira!',
  orcamentoUrl: 'https://www.tireshop.com.br/Lojas/Curitiba/Orcamento',
  instagram: 'https://www.instagram.com/tireshopcwb/',
  facebook: 'https://www.facebook.com/TireShopBR/',
  mapa: {
    link: 'https://goo.gl/maps/JVwDw5Xw4fx',
    embed:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3602.4422290341095!2d-49.26393568498543!3d-25.456904783775972!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x94dce4ed7d918171%3A0xd82b8d5ceb32463e!2sR.+Des.+Westphalen%2C+2880+-+Centro%2C+Curitiba+-+PR%2C+80220-031!5e0!3m2!1spt-BR!2sbr!4v1529341581031',
  },
  condicoes: [
    { icone: 'cartao', titulo: '10x sem juros no cartão', texto: 'Condição da loja física.' },
    { icone: 'desconto', titulo: '6% de desconto à vista', texto: 'Em compras na loja.' },
    {
      icone: 'instalacao',
      titulo: 'Instalação na hora',
      texto: 'Montagem, alinhamento e balanceamento no mesmo lugar.',
    },
  ],
  seo: {
    titulo: 'TireShop Auto Center: a sua loja de pneus em Curitiba',
    descricao:
      'Conheça nossa loja de pneus em Curitiba e confira nossos serviços de troca de óleo, check-up completo, montagem, rodízio de pneus e mais. Acesse já!',
  },
}
const BANNERS_DE_CURITIBA = [
  {
    imagem: {
      src: '/img/lojas/curitiba/banner-1.webp',
      largura: 1600,
      altura: 250,
      alt: 'Seja bem-vindo à TireShop Curitiba. Fone (41) 3333-1777. Rua Westphalen, 2880',
    },
    destino: { tipo: 'mapa' },
  },
  {
    imagem: {
      src: '/img/lojas/curitiba/banner-2.webp',
      largura: 1600,
      altura: 250,
      alt: 'Super Garantia Yokohama: garantia contra danos acidentais, válida a partir do aro 15',
    },
    destino: { tipo: 'whatsapp' },
  },
  {
    imagem: {
      src: '/img/lojas/curitiba/banner-3.webp',
      largura: 1600,
      altura: 242,
      alt: 'Revenda oficial premium Yokohama',
    },
    destino: { tipo: 'whatsapp' },
  },
] as { imagem: ImagemDaFixture; destino: DestinoDoBanner }[]
const VITRINE_DE_CURITIBA = [
  {
    id: '3084',
    slug: 'pneu-hankook-ventus-prime-2-k115-225-45-r17-91v-pneu-original-hyundai-i30-e-vw-golf',
    nome: 'Pneu Hankook Ventus Prime 2 K115 225/45 R17 91V (Pneu Original Hyundai i30 e VW Golf)',
    marca: { slug: 'hankook', nome: 'Hankook' },
    medida: '225/45 R17',
    imagem: {
      src: '/img/produtos/3084-320.webp',
      largura: 320,
      altura: 284,
      alt: 'Pneu Hankook Ventus Prime 2 K115 225/45 R17 91V (Pneu Original Hyundai i30 e VW Golf)',
    },
    total: 52900,
    parcelas: 10,
    valorParcela: 5290,
    aVista: 49726,
    descontoPercentual: 6,
    nota: 4.9,
    totalAvaliacoes: 31,
  },
  {
    id: '4589',
    slug: 'pneu-hankook-dynapro-hp2-ra33-215-60-r17-96v',
    nome: 'Pneu Hankook Dynapro HP2 RA33 215/60 R17 96V',
    marca: { slug: 'hankook', nome: 'Hankook' },
    medida: '215/60 R17',
    imagem: {
      src: '/img/produtos/4589-320.webp',
      largura: 320,
      altura: 284,
      alt: 'Pneu Hankook Dynapro HP2 RA33 215/60 R17 96V',
    },
    total: 73900,
    parcelas: 10,
    valorParcela: 7390,
    aVista: 69466,
    descontoPercentual: 6,
    nota: 4.8,
    totalAvaliacoes: 18,
  },
  {
    id: '3016',
    slug: 'pneu-yokohama-g058-cv-235-55-r18-100v',
    nome: 'Pneu Yokohama G058 CV 235/55 R18 100V',
    marca: { slug: 'yokohama', nome: 'Yokohama' },
    medida: '235/55 R18',
    imagem: {
      src: '/img/produtos/3016-320.webp',
      largura: 320,
      altura: 284,
      alt: 'Pneu Yokohama G058 CV 235/55 R18 100V',
    },
    total: 107900,
    parcelas: 10,
    valorParcela: 10790,
    aVista: 101426,
    descontoPercentual: 6,
    nota: 4.7,
    totalAvaliacoes: 12,
  },
  {
    id: '2648',
    slug: 'pneu-bridgestone-dueler-a-t-revo-2-225-65-r17-102t',
    nome: 'Pneu Bridgestone Dueler A/T Revo 2 225/65 R17 102T',
    marca: { slug: 'bridgestone', nome: 'Bridgestone' },
    medida: '225/65 R17',
    imagem: {
      src: '/img/produtos/2648-320.webp',
      largura: 320,
      altura: 284,
      alt: 'Pneu Bridgestone Dueler A/T Revo 2 225/65 R17 102T',
    },
    total: 100900,
    parcelas: 10,
    valorParcela: 10090,
    aVista: 94846,
    descontoPercentual: 6,
    nota: 4.9,
    totalAvaliacoes: 44,
  },
]
const SERVICOS_DE_CURITIBA = [
  {
    nome: 'Check-up',
    texto:
      'Na compra de pneus ou manutenção, fazemos o check-up gratuito, com avaliação dos pneus, rodas e mais de 40 componentes do sistema de freios e suspensão do seu veículo.',
    foto: { src: '/img/lojas/curitiba/check-up.webp', largura: 524, altura: 348, alt: '' },
  },
  {
    nome: 'Montagem de pneus',
    texto:
      'Executamos montagem de pneus de Passeio, SUV, Pick-up, Off-Road, Veículos Comerciais Leves e Alta Performance, a partir do aro 10”.',
    foto: { src: '/img/lojas/curitiba/montagem-de-pneus.webp', largura: 524, altura: 348, alt: '' },
  },
  {
    nome: 'Rodízio dos Pneus',
    texto:
      'Na compra ou montagem dos pneus em nossa loja, oferecemos rodízios de pneus gratuitamente a cada 5 mil km.',
    foto: { src: '/img/lojas/curitiba/rodizio-dos-pneus.webp', largura: 524, altura: 348, alt: '' },
  },
  {
    nome: 'Conserto de Pneus',
    texto:
      'Oferecemos conserto de pneus sem câmara com reparos MC (manchão combinado), também conhecidos como tip top.',
    foto: { src: '/img/lojas/curitiba/conserto-de-pneus.webp', largura: 524, altura: 348, alt: '' },
  },
  {
    nome: 'Balanceamento',
    texto: 'Fazemos balanceamento dos pneus sempre quando trocamos (montamos) e a cada 10 mil km.',
    foto: { src: '/img/lojas/curitiba/balanceamento.webp', largura: 524, altura: 348, alt: '' },
  },
  {
    nome: 'Conserto de Roda',
    texto:
      'Fazemos manutenção e reforma de rodas, mantendo a pintura original ou fazemos pintura exclusiva para atender a necessidade do cliente.',
    foto: { src: '/img/lojas/curitiba/conserto-de-roda.webp', largura: 524, altura: 348, alt: '' },
  },
  {
    nome: 'Geometria',
    texto:
      'Temos equipamentos Geometria / Alinhamento por Imagem Tridimensional "3D" , tecnologia de última geração, recomendado pelos principais fabricantes mundiais de Automóveis e Pneus.',
    foto: { src: '/img/lojas/curitiba/geometria.webp', largura: 524, altura: 348, alt: '' },
  },
  {
    nome: 'Freios',
    texto:
      'Fazemos avaliação do sistema de freios onde verificamos a necessidade de: Substituição de Peças – Trabalhamos com peças de primeira linha; Retifica em Disco ou Tambor – Fazemos retifica em disco ou tambor, caso seja identificado que as peças tenham material suficiente para a execução da retifica, ficando com a espessura acima do mínimo definida pelo fabricante; e Sangria – Sugerimos a substituição do fluido de freio e sangria sempre quando fazemos a manutenção dos freios do veículo.',
    foto: { src: '/img/lojas/curitiba/freios.webp', largura: 524, altura: 348, alt: '' },
  },
  {
    nome: 'Suspensão',
    texto:
      'Fazemos avaliação dos componentes da suspensão, os quais podem apresentar desgastes naturalmente pelo uso do veículo.',
    foto: { src: '/img/lojas/curitiba/suspensao.webp', largura: 524, altura: 348, alt: '' },
  },
  {
    nome: 'Troca de Óleo',
    texto:
      'Trabalhamos com óleo Mobil que atende todas as aplicações do mercado, para atender os carros nacionais e importados.',
    foto: { src: '/img/lojas/curitiba/troca-de-oleo.webp', largura: 400, altura: 266, alt: '' },
  },
  {
    nome: 'Higienização',
    texto:
      'Na substituição de filtro de ar condicionado, sugerimos a higienização para eliminação de fungos, ácaros e bactérias do sistema de ar condicionado e também da cabine do veículo.',
    foto: { src: '/img/lojas/curitiba/higienizacao.webp', largura: 524, altura: 348, alt: '' },
  },
]
const MARCAS_DE_CURITIBA = [
  {
    grupo: 'pneus',
    rotulo: 'Pneus',
    itens: [
      {
        nome: 'Yokohama',
        logo: {
          src: '/img/marcas-lojas/yokohama.webp',
          largura: 1122,
          altura: 160,
          alt: 'Yokohama',
        },
      },
      {
        nome: 'Achilles',
        logo: { src: '/img/marcas-lojas/achilles.webp', largura: 100, altura: 30, alt: 'Achilles' },
      },
      {
        nome: 'Prinx',
        logo: { src: '/img/marcas-lojas/prinx.webp', largura: 490, altura: 126, alt: 'Prinx' },
      },
      {
        nome: 'Fortune',
        logo: { src: '/img/marcas-lojas/fortune.webp', largura: 360, altura: 52, alt: 'Fortune' },
      },
      {
        nome: 'Michelin',
        logo: {
          src: '/img/marcas-lojas/michelin.webp',
          largura: 456,
          altura: 104,
          alt: 'Michelin',
        },
      },
    ],
  },
  {
    grupo: 'freios',
    rotulo: 'Freios',
    itens: [
      {
        nome: 'ATE',
        logo: { src: '/img/marcas-lojas/ate.webp', largura: 329, altura: 214, alt: 'ATE' },
      },
      {
        nome: 'Brembo',
        logo: { src: '/img/marcas-lojas/brembo.svg', largura: 167, altura: 40, alt: 'Brembo' },
      },
      {
        nome: 'Ferodo',
        logo: { src: '/img/marcas-lojas/ferodo.webp', largura: 200, altura: 31, alt: 'Ferodo' },
      },
      {
        nome: 'Hipper Freios',
        logo: {
          src: '/img/marcas-lojas/hipper-freios.webp',
          largura: 290,
          altura: 77,
          alt: 'Hipper Freios',
        },
      },
      {
        nome: 'Jurid',
        logo: { src: '/img/marcas-lojas/jurid.webp', largura: 480, altura: 160, alt: 'Jurid' },
      },
      {
        nome: 'Textar',
        logo: { src: '/img/marcas-lojas/textar.webp', largura: 480, altura: 276, alt: 'Textar' },
      },
      {
        nome: 'Cobreq',
        logo: { src: '/img/marcas-lojas/cobreq.webp', largura: 96, altura: 26, alt: 'Cobreq' },
      },
      {
        nome: 'Fremax',
        logo: { src: '/img/marcas-lojas/fremax.webp', largura: 183, altura: 52, alt: 'Fremax' },
      },
      {
        nome: 'TRW',
        logo: { src: '/img/marcas-lojas/trw.svg', largura: 142, altura: 40, alt: 'TRW' },
      },
      {
        nome: 'Fras-le',
        logo: { src: '/img/marcas-lojas/fras-le.webp', largura: 100, altura: 41, alt: 'Fras-le' },
      },
      {
        nome: 'Febi',
        logo: { src: '/img/marcas-lojas/febi.webp', largura: 50, altura: 51, alt: 'Febi' },
      },
      {
        nome: 'Bosch',
        logo: { src: '/img/marcas-lojas/bosch.svg', largura: 179, altura: 40, alt: 'Bosch' },
      },
      {
        nome: 'Varga',
        logo: { src: '/img/marcas-lojas/varga.webp', largura: 85, altura: 35, alt: 'Varga' },
      },
      {
        nome: 'Controil',
        logo: { src: '/img/marcas-lojas/controil.webp', largura: 100, altura: 37, alt: 'Controil' },
      },
    ],
  },
  {
    grupo: 'suspensao',
    rotulo: 'Suspensão',
    itens: [
      {
        nome: 'IMA',
        logo: { src: '/img/marcas-lojas/ima.webp', largura: 100, altura: 58, alt: 'IMA' },
      },
      {
        nome: 'Viemar',
        logo: { src: '/img/marcas-lojas/viemar.webp', largura: 293, altura: 57, alt: 'Viemar' },
      },
      {
        nome: 'KYB',
        logo: { src: '/img/marcas-lojas/kyb.svg', largura: 124, altura: 40, alt: 'KYB' },
      },
      {
        nome: 'Cofap',
        logo: { src: '/img/marcas-lojas/cofap.svg', largura: 192, altura: 40, alt: 'Cofap' },
      },
      {
        nome: 'Monroe',
        logo: { src: '/img/marcas-lojas/monroe.webp', largura: 480, altura: 77, alt: 'Monroe' },
      },
      {
        nome: 'Monroe Axios',
        logo: {
          src: '/img/marcas-lojas/monroe-axios.webp',
          largura: 100,
          altura: 26,
          alt: 'Monroe Axios',
        },
      },
      {
        nome: 'Nakata',
        logo: { src: '/img/marcas-lojas/nakata.webp', largura: 178, altura: 28, alt: 'Nakata' },
      },
    ],
  },
  {
    grupo: 'filtros',
    rotulo: 'Filtros',
    itens: [
      {
        nome: 'Filtros Mil',
        logo: {
          src: '/img/marcas-lojas/filtros-mil.webp',
          largura: 100,
          altura: 53,
          alt: 'Filtros Mil',
        },
      },
      {
        nome: 'Hengst',
        logo: { src: '/img/marcas-lojas/hengst.svg', largura: 101, altura: 40, alt: 'Hengst' },
      },
      {
        nome: 'Mann Filter',
        logo: {
          src: '/img/marcas-lojas/mann-filter.svg',
          largura: 80,
          altura: 40,
          alt: 'Mann Filter',
        },
      },
      {
        nome: 'Wega',
        logo: { src: '/img/marcas-lojas/wega.svg', largura: 104, altura: 40, alt: 'Wega' },
      },
      {
        nome: 'Tecfil',
        logo: { src: '/img/marcas-lojas/tecfil.svg', largura: 117, altura: 40, alt: 'Tecfil' },
      },
      {
        nome: 'Fram',
        logo: { src: '/img/marcas-lojas/fram.webp', largura: 400, altura: 400, alt: 'Fram' },
      },
    ],
  },
  {
    grupo: 'oleo',
    rotulo: 'Óleo de motor',
    itens: [
      {
        nome: 'Mobil',
        logo: { src: '/img/marcas-lojas/mobil.svg', largura: 131, altura: 40, alt: 'Mobil' },
      },
    ],
  },
  {
    grupo: 'outras',
    rotulo: 'Outras marcas',
    itens: [
      {
        nome: 'AC Delco',
        logo: { src: '/img/marcas-lojas/ac-delco.svg', largura: 198, altura: 40, alt: 'AC Delco' },
      },
      {
        nome: 'Autoimpact',
        logo: {
          src: '/img/marcas-lojas/autoimpact.webp',
          largura: 100,
          altura: 35,
          alt: 'Autoimpact',
        },
      },
      {
        nome: 'LuK',
        logo: { src: '/img/marcas-lojas/luk.svg', largura: 53, altura: 40, alt: 'LuK' },
      },
      {
        nome: 'NGK',
        logo: { src: '/img/marcas-lojas/ngk.svg', largura: 40, altura: 40, alt: 'NGK' },
      },
      {
        nome: 'Würth',
        logo: { src: '/img/marcas-lojas/wurth.svg', largura: 186, altura: 40, alt: 'Würth' },
      },
      {
        nome: 'FAG',
        logo: { src: '/img/marcas-lojas/fag.webp', largura: 100, altura: 45, alt: 'FAG' },
      },
      {
        nome: 'SKF',
        logo: { src: '/img/marcas-lojas/skf.svg', largura: 147, altura: 40, alt: 'SKF' },
      },
      {
        nome: 'SABÓ',
        logo: { src: '/img/marcas-lojas/sabo.webp', largura: 480, altura: 215, alt: 'SABÓ' },
      },
    ],
  },
] as {
  grupo: TipoDeGrupoDeMarcas
  rotulo: string
  itens: { nome: string; logo: ImagemDaFixture }[]
}[]
const FAQ_DE_CURITIBA = [
  {
    pergunta: 'Por que escolher a TireShop entre as lojas de pneus em Curitiba?',
    respostaHtml:
      '<p>Pela exclusividade de marcas, condições diferenciadas de pagamento, equipe especializada, ofertas de pneus em promoção em Curitiba e centralização de todos os serviços para seu veículo. Aqui, confiança e transparência vêm em primeiro lugar.</p><p>Aproveite para conhecer também nossas opções de <a href="https://www.tireshop.com.br/0/4/Pneus-Competicao" rel="noopener">pneus para competição</a> ao comprar pneus em Curitiba.</p>',
  },
  {
    pergunta: 'Como saber o melhor momento para rodízio, balanceamento ou geometria?',
    respostaHtml:
      '<p>Rodízio é indicado a cada 5.000 km. Balanceamento e geometria a cada 10.000 km ou ao notar vibrações e desgaste irregular. Consulte-nos para avaliação gratuita na TireShop.</p>',
  },
  {
    pergunta: 'Quais marcas de pneus posso encontrar na loja de pneus Curitiba?',
    respostaHtml:
      '<p>Você encontra linhas completas Yokohama, Prinx, Fortune e outras, em todos os aros. <strong>Opções exclusivas para SUV, caminhonete, passeios leves ou veículos blindados.</strong></p>',
  },
  {
    pergunta: 'A TireShop realiza troca de óleo e serviços agregados?',
    respostaHtml:
      '<p>Sim, com lubrificantes Mobil, troca de filtros, higienização, revisão de suspensão, freios e conserto de rodas. Tudo para seu carro sair pronto, com garantia e agilidade.</p><p>A TireShop se destaca entre as lojas de pneus em Curitiba pela tradição, exclusividade e compromisso com sua satisfação. Confira todas as promoções de pneus em Curitiba e faça já seu<a href="https://tireshop.com.br/Lojas/Curitiba/Orcamento" rel="noopener"> orçamento sem compromisso</a>. Seu carro merece o melhor, sua experiência começa aqui.</p>',
  },
]
const TEXTO_DE_APOIO_DE_CURITIBA =
  '<p>Quando o assunto é lojas de pneus em Curitiba, a TireShop lidera pela confiança, variedade e atendimento diferenciado. Seja para comprar pneus com exclusividade, realizar serviços essenciais como rodízio de pneus, troca de óleo e check-up automotivo completo, aqui você encontra tudo em um só lugar, com a tranquilidade de contar com uma equipe especializada.</p>'

/** Os dados de `loja-curitiba.json`: 3 banners, 4 produtos na vitrine, 11 serviços, 6 grupos de
 *  marcas, 3 condições, texto de apoio e 4 perguntas; sem agendamento e sem CNPJ. */
export function dadosDeCuritiba(): DadosDaLoja {
  return {
    slug: CURITIBA.slug,
    cidade: CURITIBA.cidade,
    uf: CURITIBA.uf,
    nome: CURITIBA.nome,
    endereco: valor(Endereco.criar(CURITIBA.endereco)),
    horario: valor(Horario.criar(CURITIBA.horario)),
    contato: valor(
      Contato.criar({
        telefone: CURITIBA.telefone,
        whatsapp: CURITIBA.whatsapp,
        instagram: CURITIBA.instagram,
        facebook: CURITIBA.facebook,
      }),
    ),
    foto: imagem(CURITIBA.foto),
    servicosResumo: CURITIBA.servicosResumo,
    apresentacao: CURITIBA.apresentacao,
    orcamentoUrl: CURITIBA.orcamentoUrl,
    banners: BANNERS_DE_CURITIBA.map((banner) => umBanner(banner.imagem, banner.destino)),
    vitrine: VITRINE_DE_CURITIBA.map(umProdutoDaVitrine),
    vitrineIlustrativa: true,
    servicos: SERVICOS_DE_CURITIBA.map((servico) => ({
      nome: servico.nome,
      texto: servico.texto,
      foto: imagem(servico.foto),
    })),
    marcas: MARCAS_DE_CURITIBA.map((grupo) =>
      umGrupoDeMarcas(grupo.grupo, grupo.rotulo, grupo.itens),
    ),
    mapa: CURITIBA.mapa,
    condicoes: CURITIBA.condicoes,
    textoApoio: {
      titulo: 'TireShop Auto Center: a sua loja de pneus em Curitiba',
      html: html(TEXTO_DE_APOIO_DE_CURITIBA),
    },
    faq: perguntas(FAQ_DE_CURITIBA),
    seo: CURITIBA.seo,
  }
}

/** Uma loja válida (Curitiba, por padrão), com sobrescritas. */
export function umaLoja(sobrescritas: Partial<DadosDaLoja> = {}): Loja {
  return valor(Loja.criar({ ...dadosDeCuritiba(), ...sobrescritas }))
}

const FAQ_DE_NOVO_HAMBURGO = [
  {
    pergunta: 'Preciso agendar para trocar os pneus?',
    respostaHtml:
      '<p>Em Novo Hamburgo você agenda no botão Agendar serviço, no alto da página.</p>',
  },
  {
    pergunta: 'Como peço um orçamento?',
    respostaHtml:
      '<p>Use o botão Solicite orçamento no alto da página ou chame a equipe pelo WhatsApp da loja. O orçamento é sem compromisso.</p>',
  },
  {
    pergunta: 'A loja faz mais do que pneus?',
    respostaHtml:
      '<p>Sim: alinhamento, balanceamento, freios, suspensão, troca de óleo e filtros, entre outros. A lista completa de cada unidade está na página da loja.</p>',
  },
  {
    pergunta: 'Quais são as condições de pagamento na loja?',
    respostaHtml:
      '<p>Parcelamos em até 10x sem juros no cartão e damos 6% de desconto à vista nas compras na loja. Confirme as campanhas do momento com a equipe.</p>',
  },
]

/** T-1216+: o que a tela de Novo Hamburgo (`loja-novo-hamburgo.json`) tem de diferente de
 *  Curitiba — o WhatsApp que é o próprio telefone, o agendamento e o FAQ no lugar do texto de
 *  apoio. Banners, vitrine, serviços e marcas ficam os de Curitiba (os testes de `ui/` desta
 *  variante não olham para eles). */
export function umaLojaDeNovoHamburgo(sobrescritas: Partial<DadosDaLoja> = {}): Loja {
  return umaLoja({
    slug: 'novo-hamburgo',
    cidade: 'Novo Hamburgo',
    uf: 'RS',
    nome: 'TireShop Autocenter Novo Hamburgo',
    endereco: valor(
      Endereco.criar({
        logradouro: 'Rua Coronel Frederico Linck, 88',
        cidade: 'Novo Hamburgo',
        uf: 'RS',
      }),
    ),
    contato: valor(
      Contato.criar({
        telefone: '(51) 3593-8888',
        whatsapp: ['555135938888'],
        instagram: 'https://www.instagram.com/tireshopnh/',
        facebook: 'https://www.facebook.com/TireShopBR/',
      }),
    ),
    foto: imagem({
      src: '/img/lojas/novo-hamburgo/fachada.webp',
      largura: 525,
      altura: 241,
      alt: 'Fachada da TireShop Novo Hamburgo',
    }),
    agendamentoUrl: 'https://www.tireshop.com.br/Lojas/NovoHamburgo/Agendamento',
    apresentacao:
      'O autocenter da TireShop em Novo Hamburgo está pronta para atendê-lo com agilidade e eficiência. As melhores marcas e o melhor serviço está aqui!',
    orcamentoUrl: 'https://www.tireshop.com.br/Lojas/NovoHamburgo/Orcamento',
    mapa: {
      link: 'https://goo.gl/ycBei9',
      embed:
        'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3465.9718790659103!2d-51.14258886223733!3d-29.69159496071471',
    },
    textoApoio: undefined,
    faq: perguntas(FAQ_DE_NOVO_HAMBURGO),
    ...sobrescritas,
  })
}
