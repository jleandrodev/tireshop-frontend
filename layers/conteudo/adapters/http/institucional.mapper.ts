import { erroDeContrato, falha, Imagem, ok, type ErroDeContrato, type Result } from '#layers/shared'
import type { Institucional, SecaoInstitucional } from '../../domain/institucional'
import type { InstitucionalDTO } from './institucional.schema'
import { paraBlocos } from './politica.mapper'

// T-1104 · REQ-11-13 (ADR 0004): `GET /institucional` no modelo do contexto. Os blocos (inclusive
// o `video`) passam pelo mesmo `paraBlocos` das políticas: HTML só como `HtmlSeguro`, capa como
// `Imagem`. O DTO não sai de adapters/.
const ENDPOINT = 'GET /institucional'

export function paraInstitucional(dto: InstitucionalDTO): Result<Institucional, ErroDeContrato> {
  const secoes: SecaoInstitucional[] = []
  for (const [indice, secao] of dto.secoes.entries()) {
    const blocos = paraBlocos(ENDPOINT, secao.blocos, `secoes.${indice}.blocos`)
    if (!blocos.ok) return blocos
    secoes.push({ titulo: secao.titulo, blocos: blocos.valor })
  }

  const blocosDoEstoque = paraBlocos(ENDPOINT, dto.estoque.blocos, 'estoque.blocos')
  if (!blocosDoEstoque.ok) return blocosDoEstoque

  const fotos: Imagem[] = []
  for (const [indice, foto] of dto.estoque.fotos.entries()) {
    const imagem = Imagem.de(foto)
    if (!imagem.ok) {
      return falha(erroDeContrato(ENDPOINT, `estoque.fotos.${indice}`, imagem.erro.motivo))
    }
    fotos.push(imagem.valor)
  }

  return ok({
    titulo: dto.titulo,
    secoes,
    fatos: dto.fatos,
    lojasTexto: dto.lojasTexto,
    estoque: { titulo: dto.estoque.titulo, blocos: blocosDoEstoque.valor, fotos },
    seo: dto.seo,
  })
}
