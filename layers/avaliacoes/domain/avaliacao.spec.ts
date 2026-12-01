import { describe, expect, test } from 'vitest'
import { umaAvaliacao, umaNota, umResumo } from './__fabricas__/avaliacao'
import { Avaliacao, type DadosDaAvaliacao } from './avaliacao'
import { ResumoAvaliacoes } from './resumo-avaliacoes'

// T-0702 · REQ-07-03, REQ-07-04, REQ-07-06: `Avaliacao` e `ResumoAvaliacoes` guardam o que a tela
// mostra.

const RAFAEL: DadosDaAvaliacao = {
  id: '3084-7',
  autor: 'Rafael J.',
  iniciais: 'RJ',
  cidade: 'Sorocaba, SP',
  data: new Date('2026-08-03T00:00:00Z'),
  nota: 5,
  texto: 'Troquei os quatro e o consumo de combustível caiu um pouco. Satisfeito.',
}

function falhaDe(dados: Partial<DadosDaAvaliacao>) {
  const resultado = Avaliacao.criar({ ...RAFAEL, ...dados })
  if (resultado.ok) throw new Error('esperava falha')
  return resultado.erro
}

describe('Avaliacao', () => {
  test('cria a avaliação de "Rafael J.", iniciais "RJ", "Sorocaba, SP", 03/08/2026, nota 5', () => {
    const resultado = Avaliacao.criar(RAFAEL)

    if (!resultado.ok) throw new Error('esperava sucesso')
    const avaliacao = resultado.valor
    expect(avaliacao.autor).toBe('Rafael J.')
    expect(avaliacao.iniciais).toBe('RJ')
    expect(avaliacao.local()).toBe('Sorocaba, SP')
    expect(avaliacao.dataIso).toBe('2026-08-03')
    expect(avaliacao.nota.valor).toBe(5)
    expect(avaliacao.texto).toBe(RAFAEL.texto)
    expect(Object.isFrozen(avaliacao)).toBe(true)
  })

  test.each(['', 'ABC', 'R1'])('recusa as iniciais "%s"', (iniciais) => {
    expect(falhaDe({ iniciais })).toMatchObject({ tipo: 'AvaliacaoInvalida', campo: 'iniciais' })
  })

  test('aceita 1 letra ("C")', () => {
    expect(Avaliacao.criar({ ...RAFAEL, iniciais: 'C' }).ok).toBe(true)
  })

  test.each([null, undefined, '  '])('cidade %s é aceita, e local() devolve nada', (cidade) => {
    expect(umaAvaliacao({ cidade }).local()).toBeUndefined()
  })

  test('a nota de uma avaliação é inteira; 4,5 é recusada', () => {
    expect(falhaDe({ nota: 4.5 })).toMatchObject({ tipo: 'AvaliacaoInvalida', campo: 'nota' })
  })

  test('nota fora de 1 a 5 é recusada como NotaInvalida', () => {
    expect(falhaDe({ nota: 6 }).tipo).toBe('NotaInvalida')
  })

  test('recusa autor vazio e data inválida', () => {
    expect(falhaDe({ autor: ' ' })).toMatchObject({ campo: 'autor' })
    expect(falhaDe({ data: new Date('x') })).toMatchObject({ campo: 'data' })
  })

  test('a data guardada não muda se o Date de origem mudar', () => {
    const data = new Date('2026-08-03T00:00:00Z')
    const avaliacao = umaAvaliacao({ data })

    data.setUTCFullYear(2000)

    expect(avaliacao.dataIso).toBe('2026-08-03')
  })

  test('assinatura(): nome e cidade sem a UF; sem cidade, ou com a cidade já no nome, só o nome', () => {
    expect(umaAvaliacao({ autor: 'Fernanda S.', cidade: 'Caxias do Sul, RS' }).assinatura()).toBe(
      'Fernanda S., Caxias do Sul',
    )
    expect(umaAvaliacao({ cidade: null }).assinatura()).toBe('Rafael J.')
    expect(umaAvaliacao({ autor: 'Cliente de Curitiba', cidade: 'Curitiba' }).assinatura()).toBe(
      'Cliente de Curitiba',
    )
  })
})

describe('ResumoAvaliacoes', () => {
  test('recusa total negativo ou fracionário', () => {
    for (const total of [-1, 2.5]) {
      const resultado = ResumoAvaliacoes.criar({
        nota: umaNota(),
        total,
        destaques: [],
        ilustrativo: true,
      })
      expect(resultado).toMatchObject({ ok: false, erro: { tipo: 'ResumoInvalido' } })
    }
  })

  test('recusa total maior que 0 sem nota', () => {
    const resultado = ResumoAvaliacoes.criar({
      nota: undefined,
      total: 3,
      destaques: [],
      ilustrativo: false,
    })

    expect(resultado.ok).toBe(false)
  })

  test('temAvaliacoes() é falso com total 0, e o resumo não tem nota', () => {
    const resumo = umResumo({ total: 0, destaques: [] })

    expect(resumo.temAvaliacoes()).toBe(false)
    expect(resumo.nota).toBeUndefined()
    expect(ResumoAvaliacoes.semAvaliacoes().temAvaliacoes()).toBe(false)
    expect(umResumo().temAvaliacoes()).toBe(true)
  })

  test('temListaCompleta() é verdadeiro com 31 avaliações e 6 destaques, e falso quando o total não passa dos destaques', () => {
    expect(umResumo({ total: 31 }).temListaCompleta()).toBe(true)
    expect(umResumo({ total: 6 }).temListaCompleta()).toBe(false)
    expect(umResumo({ total: 4, destaques: [umaAvaliacao()] }).temListaCompleta()).toBe(true)
    expect(umResumo({ total: 1, destaques: [umaAvaliacao()] }).temListaCompleta()).toBe(false)
  })

  test('guarda ilustrativo só como informação', () => {
    expect(umResumo({ ilustrativo: true }).ilustrativo).toBe(true)
    expect(umResumo({ ilustrativo: false }).ilustrativo).toBe(false)
  })

  test('limitarDestaques(6) fica com os 6 primeiros; com menos, devolve o mesmo resumo', () => {
    const resumo = umResumo()
    const oito = umResumo({ destaques: [...resumo.destaques, umaAvaliacao(), umaAvaliacao()] })

    expect(oito.limitarDestaques(6).destaques.map((a) => a.id)).toEqual(
      resumo.destaques.map((a) => a.id),
    )
    expect(oito.limitarDestaques(6).total).toBe(31)
    expect(resumo.limitarDestaques(6)).toBe(resumo)
  })

  test('é imutável, e a lista de destaques também', () => {
    const resumo = umResumo()

    expect(Object.isFrozen(resumo)).toBe(true)
    expect(Object.isFrozen(resumo.destaques)).toBe(true)
  })
})

describe('fábricas', () => {
  test('umaAvaliacao() e umResumo() criam válidos e aceitam sobrescritas', () => {
    expect(umaAvaliacao().autor).toBe('Rafael J.')
    expect(umaAvaliacao({ autor: 'Ana C.', iniciais: 'AC' }).iniciais).toBe('AC')
    expect(umResumo().destaques).toHaveLength(6)
    expect(umResumo({ nota: 4.8, total: 12400 }).nota?.formatada).toBe('4,8')
  })
})
