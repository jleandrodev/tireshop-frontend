import { Imagem, type Result } from '#layers/shared'
import type { BlocoVideo, Video } from '../bloco-de-texto'
import type { Institucional } from '../institucional'
import { umBloco } from './politica'

// T-1101 (docs/testing.md, "Fábricas"): o Sobre nós de `docs/api/examples/institucional.json` no
// modelo do domínio — 4 seções (a primeira sem título), 2 vídeos, 4 fatos, o texto das lojas e o
// estoque com 3 fotos. Os parágrafos longos estão encurtados. Os testes de `ui/` usam esta fábrica.
function valor<T, E>(resultado: Result<T, E>): T {
  if (!resultado.ok) throw new Error(`umInstitucional: ${JSON.stringify(resultado.erro)}`)
  return resultado.valor
}

function imagem(src: string, largura: number, altura: number, alt: string): Imagem {
  return valor(Imagem.de({ src, largura, altura, alt }))
}

export function umVideo(sobrescritas: Partial<Video> = {}): Video {
  return {
    id: 'NUM0AGJL3dU',
    provedor: 'youtube',
    titulo: 'TireShop - A evolução nos conecta com você!',
    canal: 'Canal da TireShop',
    capa: imagem('/img/institucional/video-NUM0AGJL3dU.webp', 960, 540, ''),
    ...sobrescritas,
  }
}

export function oSegundoVideo(): Video {
  return umVideo({
    id: 'gn6iypnkRhA',
    titulo: 'Comprar na TireShop é confiável? Uma dica do Tarso Marques!',
    canal: 'TireShop',
    capa: imagem('/img/institucional/video-gn6iypnkRhA.webp', 960, 540, ''),
  })
}

export function umBlocoDeVideo(video: Video = umVideo()): BlocoVideo {
  return { tipo: 'video', video }
}

export function umInstitucional(sobrescritas: Partial<Institucional> = {}): Institucional {
  return {
    titulo: 'Olá, somos a TireShop!',
    secoes: [
      {
        titulo: null,
        blocos: [
          umBloco.paragrafo(
            'A <a href="https://www.tireshop.com.br/">TireShop.com.br</a> é uma das pioneiras no e-commerce de pneus no Brasil, com atuação desde 2001.',
          ),
          umBloco.paragrafo(
            'Ao longo de mais de duas décadas, construímos uma reputação sólida baseada em comprometimento, agilidade na entrega e respeito ao consumidor.',
          ),
          umBlocoDeVideo(),
        ],
      },
      {
        titulo: 'Missão da TireShop',
        blocos: [
          umBloco.paragrafo(
            'A missão da TireShop é proporcionar aos nossos clientes a melhor experiência na compra de pneus online.',
          ),
          umBloco.paragrafo(
            'Nossos canais de atendimento —<strong> telefone, e-mail e WhatsApp</strong> — estão sempre abertos.',
          ),
        ],
      },
      {
        titulo: 'Nossa visão',
        blocos: [
          umBloco.paragrafo(
            'Queremos ser reconhecidos como a plataforma online de pneus mais confiável do Brasil.',
          ),
          umBloco.paragrafo(
            'Contamos com estoque 100% próprio, com<a href="https://www.tireshop.com.br/0/20/Pneus-Agricola"> pneus agrícolas</a> e mais.',
          ),
          umBlocoDeVideo(oSegundoVideo()),
        ],
      },
      {
        titulo: 'Conheça nossas lojas físicas',
        blocos: [
          umBloco.paragrafo(
            'Apesar de sermos uma referência nacional em e-commerce, também contamos com lojas físicas estrategicamente localizadas.',
          ),
          umBloco.paragrafo('Contamos com cinco lojas físicas localizadas em:'),
          umBloco.lista([
            'Curitiba (PR)',
            'São Paulo (SP)',
            'Ribeirão Preto (SP)',
            'Joinville (SC)',
            'Novo Hamburgo (RS)',
          ]),
        ],
      },
    ],
    fatos: [
      { titulo: 'Desde 2001', texto: 'no e-commerce de pneus do Brasil' },
      {
        titulo: '5 lojas físicas',
        texto: 'Curitiba, São Paulo, Ribeirão Preto, Joinville e Novo Hamburgo',
      },
      { titulo: 'Estoque 100% próprio', texto: 'a partir do Centro de Distribuição em Curitiba' },
      { titulo: 'Até 12x sem juros', texto: 'no cartão, para todo o Brasil' },
    ],
    lojasTexto:
      'Contamos ainda com cinco lojas físicas: Curitiba (PR), São Paulo(SP), Ribeirão Preto(SP), Joinville (SC) e Novo Hamburgo (RS). Visite nosso site e tire suas dúvidas! A Equipe Tireshop estará sempre à disposição.',
    estoque: {
      titulo: 'Estoque',
      blocos: [
        umBloco.paragrafo(
          'Temos um grande estoque para atender nossos clientes com qualidade e segurança.',
        ),
        umBloco.paragrafo(
          'Após a realização de um pedido de compra, o produto automaticamente é reservado e baixado do estoque.',
        ),
        umBloco.titulo(3, 'Produto indisponível ou Sob Consulta'),
        umBloco.paragrafo(
          'Quando aparecer a mensagem de "Produto Indisponível no momento" ou "Produto Sob Consulta", significa que trabalhamos com o produto, porém está em falta no estoque.',
        ),
        umBloco.paragrafo(
          'Caso tenha alguma dúvida, nossa equipe está à disposição para atender de Segunda-Feira à Sexta-Feira das 08:00 às 17:45 horas.',
        ),
      ],
      fotos: [1, 2, 3].map((n) =>
        imagem(`/img/institucional/estoque-${n}.webp`, 360, 270, `Estoque da TireShop, foto ${n}`),
      ),
    },
    seo: {
      titulo: 'Sobre nós | TireShop',
      descricao:
        'A TireShop.com.br é uma das pioneiras no e-commerce de pneus no Brasil, com atuação desde 2001.',
    },
    ...sobrescritas,
  }
}
