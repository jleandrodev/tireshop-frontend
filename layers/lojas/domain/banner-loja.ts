import { falha, ok, type Imagem, type Result } from '#layers/shared'
import { valorDeLojaInvalido, type ValorDeLojaInvalido } from './erros'

// T-1203 · REQ-12-11 (docs/domain/lojas.md, docs/api/endpoints/lojas.md): o banner da loja (faixa
// de 1600×250; no celular, a arte própria quando houver). O texto do banner está no `alt` da
// imagem — por isso `alt` vazio é recusado (Pendências: no contrato o `alt` fica em `imagem.alt`).
// O destino diz para onde o clique leva; quem resolve o endereço é a `Loja` (`destinoDoBanner`).
export type DestinoDoBanner =
  | { readonly tipo: 'mapa' | 'whatsapp' | 'orcamento' }
  | { readonly tipo: 'url'; readonly url: string }

export type BannerLoja = {
  readonly imagem: Imagem
  readonly imagemCelular?: Imagem
  readonly destino: DestinoDoBanner
}

export function criarBannerLoja(dados: {
  imagem: Imagem
  imagemCelular?: Imagem
  destino: DestinoDoBanner
}): Result<BannerLoja, ValorDeLojaInvalido> {
  if (!dados.imagem.alt.trim()) {
    return falha(valorDeLojaInvalido(`o banner ${dados.imagem.src} está sem o texto (alt)`))
  }
  if (dados.destino.tipo === 'url' && !dados.destino.url.trim()) {
    return falha(valorDeLojaInvalido(`o banner ${dados.imagem.src} leva a uma URL vazia`))
  }
  return ok(
    Object.freeze({
      imagem: dados.imagem,
      ...(dados.imagemCelular ? { imagemCelular: dados.imagemCelular } : {}),
      destino: Object.freeze({ ...dados.destino }),
    }),
  )
}
