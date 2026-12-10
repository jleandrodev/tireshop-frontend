import { faqPage, rotas, type Metadados } from '#layers/shared'
import { perguntasDaPagina, type PaginaEmBlocos } from '../domain/pagina-em-blocos'

// T-2104 · REQ-21-06 (ADR 0011): função pura, como `metadadosDaHome`. Título e descrição de `seo`;
// canônica `rotas.lp(slug)`; `noindex, follow` enquanto a página não for indexável (conteúdo de
// exemplo); o único JSON-LD é o `FAQPage`, quando há perguntas (a LP não tem migalhas).
export function metadadosDaPaginaEmBlocos(pagina: PaginaEmBlocos, origem: string): Metadados {
  const faq = faqPage(
    perguntasDaPagina(pagina).map((item) => ({
      pergunta: item.pergunta,
      respostaHtml: item.resposta.html,
    })),
  )
  return {
    titulo: pagina.seo.titulo,
    descricao: pagina.seo.descricao,
    canonica: `${origem}${rotas.lp(pagina.slug)}`,
    robots: pagina.indexavel ? 'index, follow' : 'noindex, follow',
    jsonLd: faq ? [faq] : [],
  }
}
