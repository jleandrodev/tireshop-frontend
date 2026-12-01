import { describe, expect, test } from 'vitest'
import { HubDeLojas } from './hub-de-lojas'
import { LojaResumo } from './loja-resumo'
import { umaLojaResumo, umHubDeLojas } from './__fabricas__/loja'

// T-1204 · REQ-12-02, REQ-12-03, REQ-12-05 (docs/domain/lojas.md): o resumo da loja e o hub. A
// fábrica espelha `mocks/fixtures/lojas.json`.

describe('LojaResumo', () => {
  test('guarda slug, cidade, UF, nome, endereço, horário, contato, foto, serviços, agendamento e mapa', () => {
    const loja = umaLojaResumo({}, 'novo-hamburgo')

    expect(loja).toMatchObject({
      slug: 'novo-hamburgo',
      cidade: 'Novo Hamburgo',
      uf: 'RS',
      nome: 'TireShop Autocenter Novo Hamburgo',
      agendamentoUrl: 'https://www.tireshop.com.br/Lojas/NovoHamburgo/Agendamento',
      mapaUrl: 'https://goo.gl/ycBei9',
    })
    expect(loja.endereco.linhas()).toEqual(['Rua Coronel Frederico Linck, 88', 'Novo Hamburgo/RS'])
    expect(loja.horario.linhas).toHaveLength(2)
    expect(loja.contato.telefone).toBe('(51) 3593-8888')
    expect(loja.whatsappPrincipal()).toBe('555135938888')
    expect(loja.foto.alt).toBe('Fachada da TireShop Novo Hamburgo')
    expect(loja.temAgendamento()).toBe(true)
    expect(Object.isFrozen(loja)).toBe(true)
  })

  test('servicosEmDestaque() devolve os 6 primeiros', () => {
    expect(umaLojaResumo({}, 'novo-hamburgo').servicosEmDestaque()).toEqual([
      'Pneus',
      'Freios',
      'Suspensão',
      'Amortecedores',
      'Molas',
      'Troca de Óleo e Filtros',
    ])
  })

  test('totalDeServicos() é 11 em Novo Hamburgo e 9 em Curitiba', () => {
    expect(umaLojaResumo({}, 'novo-hamburgo').totalDeServicos()).toBe(11)
    expect(umaLojaResumo({}, 'curitiba').totalDeServicos()).toBe(9)
  })

  test('sem URL de agendamento, não tem agendamento', () => {
    expect(umaLojaResumo({}, 'curitiba').temAgendamento()).toBe(false)
  })

  test('a fábrica umaLojaResumo() cria uma válida; LojaResumo.criar recusa slug fora do formato', () => {
    const loja = umaLojaResumo()

    expect(loja.slug).toBe('curitiba')
    expect(LojaResumo.criar({ ...loja.paraDados(), slug: 'São Paulo' })).toMatchObject({
      ok: false,
      erro: { tipo: 'ValorDeLojaInvalido' },
    })
    expect(LojaResumo.de(loja.paraDados()).paraDados()).toEqual(loja.paraDados())
  })
})

describe('HubDeLojas', () => {
  test('mantém as lojas na ordem recebida (Novo Hamburgo primeiro, Ribeirão Preto por último)', () => {
    const hub = umHubDeLojas()

    expect(hub.lojas.map((loja) => loja.slug)).toEqual([
      'novo-hamburgo',
      'joinville',
      'curitiba',
      'sao-paulo',
      'ribeirao-preto',
    ])
  })

  test('cidadesComAgendamento() devolve "Novo Hamburgo" e "Ribeirão Preto"', () => {
    expect(umHubDeLojas().cidadesComAgendamento()).toEqual(['Novo Hamburgo', 'Ribeirão Preto'])
  })

  test('fechamento() é texto quando há texto de apoio, mesmo havendo perguntas', () => {
    const hub = umHubDeLojas()

    expect(hub.faq).toHaveLength(8)
    expect(hub.fechamento()).toBe('texto')
    expect(umHubDeLojas({ textoApoio: undefined }).fechamento()).toBe('faq')
    expect(umHubDeLojas({ textoApoio: undefined, faq: [] }).fechamento()).toBe('nada')
  })

  test('é imutável, e de(paraDados()) devolve o mesmo hub', () => {
    const hub = umHubDeLojas()

    expect(Object.isFrozen(hub)).toBe(true)
    expect(Object.isFrozen(hub.lojas)).toBe(true)
    expect(HubDeLojas.de(hub.paraDados()).paraDados()).toEqual(hub.paraDados())
  })
})
