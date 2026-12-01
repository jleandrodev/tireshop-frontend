import { faqPage, rotas, type Metadados } from '#layers/shared'
import type { Loja } from '../domain/loja'

// T-1206 · REQ-12-22 (ADR 0011, RNF-01, spec 12 seção 6): função pura — a página aplica com
// `useSeoMeta`/`useHead`, como `metadadosDoProduto` (T-0430). A página de loja não tem migalhas,
// então não há `BreadcrumbList`. O horário não entra como `openingHoursSpecification`: é texto
// livre do cliente (Pendências, "Horário estruturado"). O telefone vai em E.164 ("+55" e os
// dígitos); as redes nulas não entram em `sameAs`.
export type AutomotiveBusinessJsonLd = {
  '@context': 'https://schema.org'
  '@type': 'AutomotiveBusiness'
  name: string
  url: string
  telephone: string
  image: string
  hasMap: string
  address: {
    '@type': 'PostalAddress'
    streetAddress: string
    addressLocality: string
    addressRegion: string
    addressCountry: 'BR'
  }
  sameAs: string[]
}

function telefoneE164(telefone: string): string {
  return `+55${telefone.replace(/\D/g, '')}`
}

export function automotiveBusiness(loja: Loja, origem: string): AutomotiveBusinessJsonLd {
  const redes = [loja.contato.instagram, loja.contato.facebook].filter(
    (rede): rede is string => rede !== undefined,
  )
  return {
    '@context': 'https://schema.org',
    '@type': 'AutomotiveBusiness',
    name: loja.nome,
    url: `${origem}${rotas.loja(loja.slug)}`,
    telephone: telefoneE164(loja.contato.telefone),
    image: new URL(loja.foto.src, origem).toString(),
    hasMap: loja.mapa.link,
    address: {
      '@type': 'PostalAddress',
      streetAddress: loja.endereco.logradouro,
      addressLocality: loja.endereco.cidade,
      addressRegion: loja.endereco.uf,
      addressCountry: 'BR',
    },
    sameAs: redes,
  }
}

export function metadadosDaLoja(loja: Loja, origem: string): Metadados {
  const jsonLd: unknown[] = [automotiveBusiness(loja, origem)]
  const faq = faqPage(
    loja.faq.map((item) => ({ pergunta: item.pergunta, respostaHtml: item.resposta.html })),
  )
  if (faq) jsonLd.push(faq)

  return {
    titulo: loja.seo.titulo,
    descricao: loja.seo.descricao,
    canonica: `${origem}${rotas.loja(loja.slug)}`,
    robots: 'index, follow',
    jsonLd,
  }
}
