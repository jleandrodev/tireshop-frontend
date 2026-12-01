import { breadcrumbList, rotas, type Metadados, type Migalha } from '#layers/shared'
import type { Produto } from '../domain/produto'

// T-0430 · REQ-04-23 (ADR 0011, RNF-01): função pura — a página aplica com `useSeoMeta`/`useHead`.
// A canônica usa o slug oficial, mesmo quando a página foi aberta sem ele (D2). O `Product` leva
// EAN, marca, a imagem de 640 px e a oferta: em estoque, o preço à vista (Pendência: validar com
// a liveSEO se é o à vista ou o total parcelado); sem estoque, `OutOfStock` e nenhum preço. As
// migalhas do JSON-LD são Home e a trilha até o produto, sem o próprio produto (é a página atual,
// já descrita pelo `Product`) — CA-04-12 pede 3 itens no 3084.
const DISPONIBILIDADE = {
  em_estoque: 'https://schema.org/InStock',
  sem_estoque: 'https://schema.org/OutOfStock',
} as const

type Oferta = {
  '@type': 'Offer'
  url: string
  priceCurrency: 'BRL'
  price?: string
  availability: string
  itemCondition: 'https://schema.org/NewCondition'
}

export type ProductJsonLd = {
  '@context': 'https://schema.org'
  '@type': 'Product'
  name: string
  sku: string
  gtin13?: string
  brand: { '@type': 'Brand'; name: string }
  image: string
  url: string
  description: string
  offers: Oferta
  aggregateRating?: { '@type': 'AggregateRating'; ratingValue: number; reviewCount: number }
}

/** "502.55": o valor que a API mandou, só escrito no formato do schema.org (sem calcular). */
function precoNoSchema(centavos: number): string {
  const texto = String(centavos).padStart(3, '0')
  return `${texto.slice(0, -2)}.${texto.slice(-2)}`
}

export function product(produto: Produto, origem: string): ProductJsonLd {
  const url = `${origem}${rotas.produto(produto)}`
  const imagem = produto.galeria[0] ?? produto.imagem
  const oferta: Oferta = {
    '@type': 'Offer',
    url,
    priceCurrency: 'BRL',
    availability: DISPONIBILIDADE[produto.disponibilidade],
    itemCondition: 'https://schema.org/NewCondition',
  }
  if (produto.mostraPreco() && produto.preco) {
    oferta.price = precoNoSchema(produto.preco.aVista.valor.centavos)
  }

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: produto.nome,
    sku: produto.id,
    ...(produto.ean ? { gtin13: produto.ean } : {}),
    brand: { '@type': 'Brand', name: produto.marca.nome },
    image: new URL(imagem.src, origem).toString(),
    url,
    description: produto.seo.descricao,
    offers: oferta,
    ...(produto.nota !== undefined
      ? {
          aggregateRating: {
            '@type': 'AggregateRating' as const,
            ratingValue: produto.nota,
            reviewCount: produto.totalAvaliacoes ?? 0,
          },
        }
      : {}),
  }
}

export function metadadosDoProduto(produto: Produto, origem: string): Metadados {
  const trilha = produto.migalhas.slice(0, -1)
  const migalhas: readonly Migalha[] = [{ rotulo: 'Home', href: rotas.home() }, ...trilha]

  return {
    titulo: produto.seo.titulo,
    descricao: produto.seo.descricao,
    canonica: `${origem}${rotas.produto(produto)}`,
    robots: 'index, follow',
    jsonLd: [product(produto, origem), breadcrumbList(migalhas, origem)],
  }
}
