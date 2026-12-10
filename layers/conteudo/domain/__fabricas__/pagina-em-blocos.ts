import { Imagem, type Result } from '#layers/shared'
import type { PaginaEmBlocos } from '../pagina-em-blocos'
import { oSegundoVideo } from './institucional'
import { osBannersDaHome, osBeneficiosDaHome } from './pagina-inicial'
import { umBloco, umHtml } from './politica'

// T-2101 (docs/testing.md, "Fábricas"): a LP de exemplo de `docs/api/examples/pagina-modelo.json`
// (campanha de pneus aro 17, textos provisórios) no modelo do domínio, com os 12 tipos de bloco na
// ordem da fixture. Os testes de `ui/` usam esta fábrica (nunca o adaptador).
function valor<T, E>(resultado: Result<T, E>): T {
  if (!resultado.ok) throw new Error(`umaPaginaEmBlocos: ${JSON.stringify(resultado.erro)}`)
  return resultado.valor
}

export function umaPaginaEmBlocos(sobrescritas: Partial<PaginaEmBlocos> = {}): PaginaEmBlocos {
  return {
    slug: 'modelo',
    titulo: 'Pneus aro 17 para o seu carro, com entrega em todo o Brasil',
    seo: {
      titulo: 'Pneus aro 17: campanha de exemplo | TireShop',
      descricao: 'Página modelo de campanha: pneus aro 17 para carros e SUVs.',
    },
    indexavel: false,
    blocos: [
      { tipo: 'banner', banners: osBannersDaHome().slice(0, 1) },
      {
        tipo: 'abertura',
        blocos: [umBloco.paragrafo('[Texto provisório] O aro 17 é a medida mais comum.')],
        video: oSegundoVideo(),
      },
      { tipo: 'busca' },
      {
        tipo: 'vitrine',
        titulo: 'Pneus aro 17 em destaque',
        texto: '[Texto provisório] Uma seleção de pneus aro 17.',
        categoria: 'carros-aro-17',
        link: { rotulo: 'Ver todos os pneus aro 17', href: '/c/carros-aro-17' },
      },
      {
        tipo: 'beneficios',
        titulo: 'Por que comprar o seu aro 17 na TireShop',
        itens: osBeneficiosDaHome(),
      },
      {
        tipo: 'texto',
        titulo: 'Como escolher o pneu aro 17 certo',
        blocos: [umBloco.paragrafo('[Texto provisório] Confira a medida completa.')],
      },
      { tipo: 'marcas' },
      { tipo: 'lojas' },
      { tipo: 'avaliacoes' },
      {
        tipo: 'textoDeApoio',
        titulo: 'Pneus aro 17 com quem vende pneus desde 2001',
        html: umHtml('<p>[Texto provisório] Texto de apoio de SEO da campanha.</p>'),
        imagem: valor(
          Imagem.de({ src: '/img/banners/seo-q@1x.webp', largura: 560, altura: 560, alt: '' }),
        ),
      },
      {
        tipo: 'perguntas',
        titulo: 'Perguntas sobre pneus aro 17',
        itens: [
          { pergunta: 'Posso trocar só dois pneus aro 17?', resposta: umHtml('<p>Pode.</p>') },
          { pergunta: 'Os pneus têm garantia?', resposta: umHtml('<p>Sim.</p>') },
        ],
      },
      {
        tipo: 'contato',
        titulo: 'Ficou com dúvida sobre a medida?',
        html: umHtml('[Texto provisório] Fale com a nossa equipe.'),
      },
    ],
    ...sobrescritas,
  }
}
