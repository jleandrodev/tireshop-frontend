import { breadcrumbList, faqPage, rotas, type Metadados, type Migalha } from '#layers/shared'
import type { HubDeLojas } from '../domain/hub-de-lojas'

// T-1207 · REQ-12-07 (ADR 0011, RNF-01): função pura, como `metadadosDaCategoria` (T-0318). As
// migalhas são as do topo do hub (Home › Lojas físicas); o `FAQPage` sai das perguntas do hub
// mesmo quando a tela mostra o texto de apoio no lugar do acordeão (CA-12-02).
export function migalhasDoHub(): readonly Migalha[] {
  return [
    { rotulo: 'Home', href: rotas.home() },
    { rotulo: 'Lojas físicas', href: null },
  ]
}

export function metadadosDoHub(hub: HubDeLojas, origem: string): Metadados {
  const jsonLd: unknown[] = [breadcrumbList(migalhasDoHub(), origem)]
  const faq = faqPage(
    hub.faq.map((item) => ({ pergunta: item.pergunta, respostaHtml: item.resposta.html })),
  )
  if (faq) jsonLd.push(faq)

  return {
    titulo: hub.seo.titulo,
    descricao: hub.seo.descricao,
    canonica: `${origem}${rotas.lojas()}`,
    robots: 'index, follow',
    jsonLd,
  }
}
