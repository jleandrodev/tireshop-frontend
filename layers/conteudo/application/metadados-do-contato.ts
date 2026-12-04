import { breadcrumbList, faqPage, rotas, type Metadados, type Migalha } from '#layers/shared'
import type { PerguntaFrequente } from '../domain/pagina-inicial'

// T-1449 · REQ-14-18 (ADR 0011, P25): metadados da página de contato — indexável, com migalhas e,
// quando há perguntas, `FAQPage`.
export type MetadadosDoContato = {
  readonly metadados: Metadados
  /** Sem a Home: o componente `Migalhas` a acrescenta. */
  readonly migalhas: readonly Migalha[]
}

export function metadadosDoContato(
  perguntasDaPagina: readonly PerguntaFrequente[],
  origem: string,
): MetadadosDoContato {
  const migalhas: readonly Migalha[] = [{ rotulo: 'Contato', href: null }]
  const faq = faqPage(
    perguntasDaPagina.map((item) => ({
      pergunta: item.pergunta,
      respostaHtml: item.resposta.html,
    })),
  )
  return {
    migalhas,
    metadados: {
      titulo: 'Contato: WhatsApp, telefone e lojas | TireShop',
      descricao:
        'Fale com a TireShop pelo WhatsApp, telefone, e-mail ou formulário, e veja o contato de cada loja física.',
      canonica: `${origem}${rotas.contato()}`,
      robots: 'index, follow',
      jsonLd: [
        breadcrumbList([{ rotulo: 'Home', href: rotas.home() }, ...migalhas], origem),
        ...(faq ? [faq] : []),
      ],
    },
  }
}
