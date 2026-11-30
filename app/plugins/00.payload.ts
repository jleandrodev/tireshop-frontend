import { Dinheiro, HtmlSeguro, Imagem, Slug } from '~~/layers/shared'
import { OpcoesDeMedida, Preco } from '~~/layers/catalogo'

// T-0205/T-0316: classes com construtor privado (T-0107, T-0102, T-0104...) — o serializador do
// payload do Nuxt (devalue) só sabe serializar POJOs; sem isto, qualquer `useAsyncData` que
// devolva uma dessas em algum campo (o logo de cada marca em `Navegacao`; `preco`/`slug` na
// listagem de produtos; `textoApoio.html` na categoria, T-0316) derruba o SSR com "Cannot
// stringify arbitrary non-POJOs" (achado só ao renderizar, de verdade, uma página com dado real
// — nenhum teste de unidade serializa o payload). Nomeado "00." para registrar antes de
// qualquer outro plugin produzir dado para o payload. `Preco` contém `Dinheiro`: devalue repete
// a redução para os valores aninhados, então o reducer de `Preco` pode devolver instâncias de
// `Dinheiro` sem convertê-las ele mesmo.
type ImagemSerializada = [src: string, largura: number, altura: number, alt: string]
type DinheiroSerializada = [centavos: number, moeda: string]
type PrecoSerializada = [
  parcelado: { total: Dinheiro; parcelas: number; valorParcela: Dinheiro },
  aVista: { valor: Dinheiro; descontoPercentual: number },
  de: Dinheiro | undefined,
]
type OpcoesDeMedidaSerializada = [
  larguras: readonly number[],
  alturasPorLargura: Record<string, readonly number[]>,
  arosPorMedida: Record<string, readonly string[]>,
  aros: readonly string[],
]

// T-0511: `OpcoesDeMedida` (T-0501) não expõe os mapas internos — só métodos de consulta — então
// a redução reconstrói o mesmo formato que `OpcoesDeMedida.de()` espera varrendo largura ×
// altura pelas próprias consultas públicas, em vez de acessar campo privado.
function paraDadosDeOpcoesDeMedida(opcoes: OpcoesDeMedida): OpcoesDeMedidaSerializada {
  const larguras = opcoes.larguras()
  const alturasPorLargura: Record<string, readonly number[]> = {}
  const arosPorMedida: Record<string, readonly string[]> = {}
  for (const largura of larguras) {
    const alturas = opcoes.alturasDe(largura)
    alturasPorLargura[String(largura)] = alturas
    for (const altura of alturas) {
      arosPorMedida[`${largura}/${altura}`] = opcoes.arosDe(largura, altura)
    }
  }
  return [larguras, alturasPorLargura, arosPorMedida, opcoes.aros()]
}

export default definePayloadPlugin(() => {
  definePayloadReducer(
    'Imagem',
    (dado): ImagemSerializada | false =>
      dado instanceof Imagem && [dado.src, dado.largura, dado.altura, dado.alt],
  )
  definePayloadReviver('Imagem', ([src, largura, altura, alt]: ImagemSerializada) => {
    const resultado = Imagem.de({ src, largura, altura, alt })
    return resultado.ok ? resultado.valor : undefined
  })

  definePayloadReducer(
    'Dinheiro',
    (dado): DinheiroSerializada | false => dado instanceof Dinheiro && [dado.centavos, dado.moeda],
  )
  definePayloadReviver('Dinheiro', ([centavos, moeda]: DinheiroSerializada) => {
    const resultado = Dinheiro.deCentavos(centavos, moeda)
    return resultado.ok ? resultado.valor : undefined
  })

  definePayloadReducer(
    'Preco',
    (dado): PrecoSerializada | false =>
      dado instanceof Preco && [dado.parcelado, dado.aVista, dado.de],
  )
  definePayloadReviver('Preco', ([parcelado, aVista, de]: PrecoSerializada) => {
    const resultado = Preco.de({ parcelado, aVista, de })
    return resultado.ok ? resultado.valor : undefined
  })

  definePayloadReducer('Slug', (dado): string | false => dado instanceof Slug && dado.valor)
  definePayloadReviver('Slug', (valor: string) => {
    const resultado = Slug.de(valor)
    return resultado.ok ? resultado.valor : undefined
  })

  definePayloadReducer(
    'HtmlSeguro',
    (dado): string | false => dado instanceof HtmlSeguro && dado.html,
  )
  definePayloadReviver('HtmlSeguro', (html: string) => {
    const resultado = HtmlSeguro.criar(html, { tabelas: true })
    return resultado.ok ? resultado.valor : undefined
  })

  definePayloadReducer(
    'OpcoesDeMedida',
    (dado): OpcoesDeMedidaSerializada | false =>
      dado instanceof OpcoesDeMedida && paraDadosDeOpcoesDeMedida(dado),
  )
  definePayloadReviver(
    'OpcoesDeMedida',
    ([larguras, alturasPorLargura, arosPorMedida, aros]: OpcoesDeMedidaSerializada) =>
      OpcoesDeMedida.de({ larguras, alturasPorLargura, arosPorMedida, aros }),
  )
})
