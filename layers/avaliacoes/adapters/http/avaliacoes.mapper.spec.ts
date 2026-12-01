import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { paraAvaliacao, paraPaginaDeAvaliacoes, paraResumoAvaliacoes } from './avaliacoes.mapper'
import {
  FatiaDeAvaliacoesSchema,
  ResumoDeAvaliacoesSchema,
  type AvaliacaoDTO,
} from './avaliacoes.schema'

// T-0705 · REQ-07-02, REQ-07-03, REQ-07-04: os schemas e os mappers entendem as três fixtures.

const raiz = join(import.meta.dirname, '..', '..', '..', '..')
const ENDPOINT = 'GET /produtos/3084/avaliacoes'

function fixture(nome: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(raiz, 'mocks', 'fixtures', `${nome}.json`), 'utf8'))
}

function resumoDe(nome: string) {
  const dto = ResumoDeAvaliacoesSchema.parse(fixture(nome))
  const resultado = paraResumoAvaliacoes(dto, 'GET /x')
  if (!resultado.ok) throw new Error('esperava sucesso: ' + JSON.stringify(resultado.erro))
  return resultado.valor
}

function caminhoDoErro(schema: typeof ResumoDeAvaliacoesSchema, dado: unknown): string {
  const resultado = schema.safeParse(dado)
  if (resultado.success) throw new Error('esperava falha do schema')
  return resultado.error.issues[0]!.path.join('.')
}

const RAFAEL: AvaliacaoDTO = {
  id: '3084-7',
  autor: 'Rafael J.',
  iniciais: 'RJ',
  cidade: 'Sorocaba, SP',
  data: '2026-08-03',
  nota: 5,
  texto: 'Troquei os quatro.',
}

describe('schemas e mappers de avaliações', () => {
  test('avaliacoes-resumo.json valida e vira ResumoAvaliacoes com 4 destaques', () => {
    const resumo = resumoDe('avaliacoes-resumo')

    expect(resumo.nota?.formatada).toBe('4,8')
    expect(resumo.total).toBe(12400)
    expect(resumo.destaques).toHaveLength(4)
    expect(resumo.destaques[0]?.iniciais).toBe('C')
    expect(resumo.ilustrativo).toBe(true)
  })

  test('produto-3084-avaliacoes-resumo.json vira resumo com nota 4,9 e 6 destaques', () => {
    const resumo = resumoDe('produto-3084-avaliacoes-resumo')

    expect(resumo.nota?.formatada).toBe('4,9')
    expect(resumo.total).toBe(31)
    expect(resumo.destaques.map((a) => a.autor)[0]).toBe('Fernanda S.')
    expect(resumo.destaques).toHaveLength(6)
  })

  test('produto-3084-avaliacoes.json vira 5 avaliações, com total 31', () => {
    const dto = FatiaDeAvaliacoesSchema.parse(fixture('produto-3084-avaliacoes'))

    const resultado = paraPaginaDeAvaliacoes(dto, 1, ENDPOINT)

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.itens).toHaveLength(5)
    expect(resultado.valor.itens[0]?.autor).toBe('Rafael J.')
    expect(resultado.valor.total).toBe(31)
    expect(resultado.valor.pagina).toBe(1)
  })

  test('cidade: null vira avaliação sem cidade; data em ISO vira data', () => {
    const resultado = paraAvaliacao({ ...RAFAEL, cidade: null }, ENDPOINT, 'itens.0')

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.local()).toBeUndefined()
    expect(resultado.valor.data).toEqual(new Date('2026-08-03T00:00:00Z'))
    expect(resultado.valor.dataIso).toBe('2026-08-03')
  })

  test('data que não existe vira ErroDeContrato com o caminho do campo', () => {
    const resultado = paraAvaliacao({ ...RAFAEL, data: '2026-02-30' }, ENDPOINT, 'itens.2')

    expect(resultado).toMatchObject({
      ok: false,
      erro: { tipo: 'ErroDeContrato', endpoint: ENDPOINT, caminho: 'itens.2.data' },
    })
  })

  test('iniciais com símbolo passam no schema, mas o domínio recusa, com o caminho', () => {
    const resultado = paraAvaliacao({ ...RAFAEL, iniciais: 'R1' }, ENDPOINT, 'itens.0')

    expect(resultado).toMatchObject({ ok: false, erro: { caminho: 'itens.0.iniciais' } })
  })

  test('nota 6 ou iniciais com 3 letras são recusadas pelo schema, com o caminho do campo', () => {
    const base = fixture('produto-3084-avaliacoes-resumo') as { destaques: AvaliacaoDTO[] }
    const comNota6 = { ...base, destaques: [{ ...base.destaques[0], nota: 6 }] }
    const comTresLetras = { ...base, destaques: [{ ...base.destaques[0], iniciais: 'ABC' }] }

    expect(caminhoDoErro(ResumoDeAvaliacoesSchema, comNota6)).toBe('destaques.0.nota')
    expect(caminhoDoErro(ResumoDeAvaliacoesSchema, comTresLetras)).toBe('destaques.0.iniciais')
    expect(
      FatiaDeAvaliacoesSchema.safeParse({
        ...fixture('produto-3084-avaliacoes'),
        itens: [{ ...RAFAEL, nota: 4.5 }],
      }).success,
    ).toBe(false)
  })

  test('{ nota, total: 0, destaques: [] } é aceito e vira resumo sem avaliações', () => {
    const dto = ResumoDeAvaliacoesSchema.parse({
      nota: 5,
      total: 0,
      destaques: [],
      ilustrativo: true,
    })

    const resultado = paraResumoAvaliacoes(dto, 'GET /x')

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.temAvaliacoes()).toBe(false)
    expect(resultado.valor.destaques).toEqual([])
  })

  test('campo desconhecido é ignorado', () => {
    const resultado = ResumoDeAvaliacoesSchema.safeParse({
      ...fixture('avaliacoes-resumo'),
      origem: 'trustvox',
    })

    expect(resultado.success).toBe(true)
    if (!resultado.success) throw new Error('esperava sucesso')
    expect(resultado.data).not.toHaveProperty('origem')
  })
})
