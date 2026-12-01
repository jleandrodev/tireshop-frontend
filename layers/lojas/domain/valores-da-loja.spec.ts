import { describe, expect, test } from 'vitest'
import { Contato, type DadosDoContato } from './contato'
import { Endereco } from './endereco'
import { Horario } from './horario'

// T-1201 · REQ-12-13, REQ-12-20 (docs/domain/lojas.md): os value objects da loja validam os
// próprios dados na criação e são imutáveis. Números das lojas de `_base/lojas.json`.

function contato(dados: DadosDoContato): Contato {
  const resultado = Contato.criar(dados)
  if (!resultado.ok) throw new Error(resultado.erro.motivo)
  return resultado.valor
}

const CURITIBA = { telefone: '(41) 3333-1777', whatsapp: ['5541984816579', '5541991558619'] }
const NOVO_HAMBURGO = { telefone: '(51) 3593-8888', whatsapp: ['555135938888'] }
const SAO_PAULO = { telefone: '(11) 2619.0748', whatsapp: ['551126190748', '5511947209397'] }

describe('Endereco', () => {
  test('recusa UF que não tem 2 letras', () => {
    for (const uf of ['P', 'PRR', '', 'P1']) {
      const resultado = Endereco.criar({
        logradouro: 'Rua Westphalen, 2880',
        cidade: 'Curitiba',
        uf,
      })
      expect(resultado).toMatchObject({ ok: false, erro: { tipo: 'ValorDeLojaInvalido' } })
    }
  })

  test('linhas() devolve "Rua Westphalen, 2880" e "Curitiba/PR"', () => {
    const resultado = Endereco.criar({
      logradouro: 'Rua Westphalen, 2880',
      cidade: 'Curitiba',
      uf: 'PR',
    })

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.linhas()).toEqual(['Rua Westphalen, 2880', 'Curitiba/PR'])
    expect(Object.isFrozen(resultado.valor)).toBe(true)
  })

  test('paraDados() devolve os campos como vieram', () => {
    const dados = { logradouro: 'Rua Westphalen, 2880', cidade: 'Curitiba', uf: 'PR' }
    const resultado = Endereco.criar(dados)

    expect(resultado.ok && resultado.valor.paraDados()).toEqual(dados)
  })
})

describe('Horario', () => {
  test('recusa lista vazia', () => {
    expect(Horario.criar([])).toMatchObject({ ok: false, erro: { tipo: 'ValorDeLojaInvalido' } })
  })

  test('guarda as linhas como vieram, imutáveis', () => {
    const linhas = ['Segunda a Sexta das 08:00 às 18:00', 'Sábado das 08:00 às 12:00']
    const resultado = Horario.criar(linhas)

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.linhas).toEqual(linhas)
    expect(resultado.valor.emUmaLinha()).toBe(
      'Segunda a Sexta das 08:00 às 18:00 · Sábado das 08:00 às 12:00',
    )
    expect(Object.isFrozen(resultado.valor.linhas)).toBe(true)
  })
})

describe('Contato', () => {
  test('recusa lista de WhatsApp vazia', () => {
    expect(Contato.criar({ telefone: '(41) 3333-1777', whatsapp: [] })).toMatchObject({
      ok: false,
      erro: { tipo: 'ValorDeLojaInvalido' },
    })
  })

  test('recusa número que não seja só dígitos começando por 55', () => {
    for (const numero of ['+5541984816579', '41984816579', '(41) 98481-6579', '5441984816579']) {
      const resultado = Contato.criar({ telefone: '(41) 3333-1777', whatsapp: [numero] })
      expect(resultado).toMatchObject({ ok: false, erro: { tipo: 'ValorDeLojaInvalido' } })
    }
  })

  test('whatsappPrincipal() é o primeiro da lista (5541984816579 em Curitiba)', () => {
    expect(contato(CURITIBA).whatsappPrincipal()).toBe('5541984816579')
  })

  test('whatsappsAlemDoTelefone() é vazio em Novo Hamburgo', () => {
    expect(contato(NOVO_HAMBURGO).whatsappsAlemDoTelefone()).toEqual([])
  })

  test('em Curitiba devolve os dois WhatsApps', () => {
    expect(contato(CURITIBA).whatsappsAlemDoTelefone()).toEqual(['5541984816579', '5541991558619'])
  })

  test('em São Paulo (telefone escrito com ponto) devolve só 5511947209397: compara os dígitos', () => {
    expect(contato(SAO_PAULO).whatsappsAlemDoTelefone()).toEqual(['5511947209397'])
  })

  test('linkWhatsapp() aponta para o principal; com mensagem, acrescenta ?text= codificado', () => {
    const curitiba = contato(CURITIBA)

    expect(curitiba.linkWhatsapp()).toBe('https://wa.me/5541984816579')
    expect(curitiba.linkWhatsapp('Olá, quero um orçamento & agenda')).toBe(
      'https://wa.me/5541984816579?text=Ol%C3%A1%2C%20quero%20um%20or%C3%A7amento%20%26%20agenda',
    )
  })

  test('é imutável, e paraDados() devolve o que entrou', () => {
    const dados = { ...CURITIBA, instagram: 'https://www.instagram.com/tireshopcwb/' }
    const curitiba = contato(dados)

    expect(Object.isFrozen(curitiba)).toBe(true)
    expect(Object.isFrozen(curitiba.whatsapp)).toBe(true)
    expect(curitiba.paraDados()).toEqual({ ...dados, facebook: undefined })
  })
})
