import { falha, ok, type Result } from '#layers/shared'
import { valorDeLojaInvalido, type ValorDeLojaInvalido } from './erros'

// T-1201 · REQ-12-13, REQ-12-20 (docs/domain/lojas.md): o endereço da loja, como a tela o mostra
// em duas linhas ("Rua Westphalen, 2880" e "Curitiba/PR"). A UF tem 2 letras; guardada em
// maiúsculas.
export type DadosDoEndereco = {
  readonly logradouro: string
  readonly cidade: string
  readonly uf: string
}

const FORMATO_UF = /^[A-Za-z]{2}$/

export class Endereco {
  private constructor(
    readonly logradouro: string,
    readonly cidade: string,
    readonly uf: string,
  ) {
    Object.freeze(this)
  }

  static criar(dados: DadosDoEndereco): Result<Endereco, ValorDeLojaInvalido> {
    if (!FORMATO_UF.test(dados.uf)) {
      return falha(valorDeLojaInvalido(`UF precisa ter 2 letras: "${dados.uf}"`))
    }
    return ok(new Endereco(dados.logradouro, dados.cidade, dados.uf.toUpperCase()))
  }

  /** O logradouro e "Cidade/UF". */
  linhas(): readonly [string, string] {
    return [this.logradouro, `${this.cidade}/${this.uf}`]
  }

  paraDados(): DadosDoEndereco {
    return { logradouro: this.logradouro, cidade: this.cidade, uf: this.uf }
  }
}
