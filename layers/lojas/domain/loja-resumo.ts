import { falha, ok, Slug, type Imagem, type Result } from '#layers/shared'
import type { Contato } from './contato'
import type { Endereco } from './endereco'
import { valorDeLojaInvalido, type ValorDeLojaInvalido } from './erros'
import type { Horario } from './horario'

// T-1204 · REQ-12-02, REQ-12-26, REQ-12-27, REQ-12-28 (docs/domain/lojas.md): a loja na forma
// resumida de `GET /lojas` — o hub, o mega menu "Lojas Físicas", o Sobre nós e a seção de lojas da
// Home. O contato aqui é só telefone e WhatsApp (sem redes). O cartão do hub mostra os 6 primeiros
// serviços. Imutável; `de`/`paraDados` atravessam o payload do Nuxt.
export const SERVICOS_EM_DESTAQUE = 6

export type DadosDaLojaResumo = {
  readonly slug: string
  readonly cidade: string
  readonly uf: string
  readonly nome: string
  readonly endereco: Endereco
  readonly horario: Horario
  readonly contato: Contato
  readonly foto: Imagem
  readonly servicos: readonly string[]
  readonly agendamentoUrl?: string
  /** "Como chegar": abre o Google Maps. */
  readonly mapaUrl: string
}

export class LojaResumo {
  readonly slug: string
  readonly cidade: string
  readonly uf: string
  readonly nome: string
  readonly endereco: Endereco
  readonly horario: Horario
  readonly contato: Contato
  readonly foto: Imagem
  readonly servicos: readonly string[]
  readonly agendamentoUrl?: string
  readonly mapaUrl: string

  private constructor(dados: DadosDaLojaResumo) {
    this.slug = dados.slug
    this.cidade = dados.cidade
    this.uf = dados.uf
    this.nome = dados.nome
    this.endereco = dados.endereco
    this.horario = dados.horario
    this.contato = dados.contato
    this.foto = dados.foto
    this.servicos = Object.freeze([...dados.servicos])
    this.agendamentoUrl = dados.agendamentoUrl
    this.mapaUrl = dados.mapaUrl
    Object.freeze(this)
  }

  static criar(dados: DadosDaLojaResumo): Result<LojaResumo, ValorDeLojaInvalido> {
    const slug = Slug.de(dados.slug)
    if (!slug.ok) return falha(valorDeLojaInvalido(`slug da loja: ${slug.erro.motivo}`))
    return ok(new LojaResumo(dados))
  }

  /** Sem validar: só para o que já foi validado (o reviver do payload do Nuxt). */
  static de(dados: DadosDaLojaResumo): LojaResumo {
    return new LojaResumo(dados)
  }

  paraDados(): DadosDaLojaResumo {
    return {
      slug: this.slug,
      cidade: this.cidade,
      uf: this.uf,
      nome: this.nome,
      endereco: this.endereco,
      horario: this.horario,
      contato: this.contato,
      foto: this.foto,
      servicos: this.servicos,
      agendamentoUrl: this.agendamentoUrl,
      mapaUrl: this.mapaUrl,
    }
  }

  servicosEmDestaque(): readonly string[] {
    return this.servicos.slice(0, SERVICOS_EM_DESTAQUE)
  }

  totalDeServicos(): number {
    return this.servicos.length
  }

  temAgendamento(): boolean {
    return this.agendamentoUrl !== undefined
  }

  whatsappPrincipal(): string {
    return this.contato.whatsappPrincipal()
  }
}
