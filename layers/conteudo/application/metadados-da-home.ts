import { faqPage, rotas, type Metadados } from '#layers/shared'
import type { PaginaInicial } from '../domain/pagina-inicial'

// T-0914 · REQ-09-17 (ADR 0011, RNF-01): função pura, como `metadadosDoHub` (T-1207) e
// `metadadosDaCategoria` (T-0318). Título e descrição vêm de `seo`; a canônica é a raiz do site,
// sem parâmetros; o único JSON-LD é o `FAQPage` das perguntas (a Home não tem migalhas, então não
// há `BreadcrumbList`; `Organization` e `WebSite` estão em Pendências).
export function metadadosDaHome(pagina: PaginaInicial, origem: string): Metadados {
  const faq = faqPage(
    pagina.faq.map((item) => ({ pergunta: item.pergunta, respostaHtml: item.resposta.html })),
  )

  return {
    titulo: pagina.seo.titulo,
    descricao: pagina.seo.descricao,
    canonica: `${origem}${rotas.home()}`,
    robots: 'index, follow',
    jsonLd: faq ? [faq] : [],
  }
}
