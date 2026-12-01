import { breadcrumbList, faqPage, rotas, type Metadados, type Migalha } from '#layers/shared'
import { perguntas, type Politica } from '../domain/politica'

// T-1004 · REQ-10-12 (ADR 0011, RNF-01): função pura, como `metadadosDaHome` (T-0914) e
// `metadadosDoComparar` (T-0814); a página aplica com `useSeoMeta`/`useHead`. Título e descrição
// vêm de `seo`; a canônica é `rotas.politica(slug)`; "Ajuda" é texto, sem link (não há página
// `/ajuda`, spec 10, seção 7). `FAQPage` só quando há bloco `faq`.
export type MetadadosDaPolitica = {
  readonly metadados: Metadados
  /** Sem a Home: o componente `Migalhas` a acrescenta. */
  readonly migalhas: readonly Migalha[]
}

export function metadadosDaPolitica(politica: Politica, origem: string): MetadadosDaPolitica {
  const migalhas: readonly Migalha[] = [
    { rotulo: 'Ajuda', href: null },
    { rotulo: politica.rotuloMenu, href: null },
  ]
  const faq = faqPage(
    perguntas(politica).map((item) => ({
      pergunta: item.pergunta,
      respostaHtml: item.resposta.html,
    })),
  )

  return {
    migalhas,
    metadados: {
      titulo: politica.seo.titulo,
      descricao: politica.seo.descricao,
      canonica: `${origem}${rotas.politica(politica.slug)}`,
      robots: 'index, follow',
      jsonLd: [
        breadcrumbList([{ rotulo: 'Home', href: rotas.home() }, ...migalhas], origem),
        ...(faq ? [faq] : []),
      ],
    },
  }
}
