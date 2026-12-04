import { describe, expect, expectTypeOf, test } from 'vitest'
import { criarTitulo, type BlocoDeTexto, type TipoDeBloco } from './bloco-de-texto'
import {
  CONTATO_DE_TROCAS,
  umaPolitica,
  umaPoliticaDePerguntasFrequentes,
  umBloco,
} from './__fabricas__/politica'
import { nivelDasPerguntas, perguntas, temFaq, textoDeContato } from './politica'

// T-1001 · REQ-10-04, REQ-10-05, REQ-10-06, REQ-10-08: a política guarda os blocos na ordem e não
// mexe no texto do cliente.

const CONTATO_PADRAO = {
  email: 'contato@tireshop.com.br',
  telefone: '(41) 3317-2251',
  whatsapp: '554133172251',
}

describe('Politica', () => {
  test('guarda slug, título, rótulo do menu, ícone, data de atualização e os blocos na ordem recebida', () => {
    const politica = umaPolitica()

    expect(politica.slug).toBe('trocas-e-devolucoes')
    expect(politica.titulo).toBe('Política de trocas e devoluções TireShop: Saiba como funciona')
    expect(politica.rotuloMenu).toBe('Trocas e Devoluções')
    expect(politica.icone).toBe('package')
    expect(politica.atualizadoEm).toBe('2026-11-04')
    expect(politica.blocos.map((bloco) => bloco.tipo)).toEqual([
      'paragrafo',
      'aviso',
      'aviso',
      'titulo',
      'passos',
      'titulo',
      'paragrafo',
      'titulo',
      'paragrafo',
    ])
  })

  test('é imutável: a política e a lista de blocos estão congeladas', () => {
    const politica = umaPolitica()

    expect(Object.isFrozen(politica)).toBe(true)
    expect(Object.isFrozen(politica.blocos)).toBe(true)
  })

  // T-1101: a união ganhou o `video` (Sobre nós) e, em T-1603, o `imagem` (blog); continua fechada.
  test('BlocoDeTexto é uma união fechada de paragrafo, titulo, lista, passos, aviso, faq, video e imagem', () => {
    expectTypeOf<TipoDeBloco>().toEqualTypeOf<
      'paragrafo' | 'titulo' | 'lista' | 'passos' | 'aviso' | 'faq' | 'video' | 'imagem'
    >()
    // @ts-expect-error tipo fora da união
    const desconhecido: BlocoDeTexto = { tipo: 'tabela', linhas: [] }
    expect(desconhecido).toBeDefined()
  })

  test('titulo com nível 2 ou 3 é aceito; fora disso é recusado', () => {
    expect(criarTitulo(2, 'Procedimentos')).toEqual({
      ok: true,
      valor: { tipo: 'titulo', nivel: 2, texto: 'Procedimentos' },
    })
    expect(criarTitulo(3, 'Sub').ok).toBe(true)
    expect(criarTitulo(1, 'H1')).toMatchObject({ ok: false, erro: { tipo: 'BlocoInvalido' } })
    expect(criarTitulo(4, 'H4')).toMatchObject({ ok: false, erro: { tipo: 'BlocoInvalido' } })
  })

  test('temFaq() é verdadeiro com bloco faq e falso só com parágrafos', () => {
    expect(temFaq(umaPoliticaDePerguntasFrequentes())).toBe(true)
    expect(temFaq(umaPolitica({ blocos: [umBloco.paragrafo('Só texto.')] }))).toBe(false)
  })

  test('perguntas() junta as perguntas de todos os blocos faq, na ordem', () => {
    const [a, b, c] = umaPoliticaDePerguntasFrequentes().blocos.flatMap((bloco) =>
      bloco.tipo === 'faq' ? bloco.itens : [],
    )
    const politica = umaPolitica({
      blocos: [umBloco.faq([a!]), umBloco.paragrafo('Meio.'), umBloco.faq([b!, c!])],
    })

    expect(perguntas(politica).map((item) => item.pergunta)).toEqual([
      'TireShop tem loja física?',
      'É possível realizar a troca ou devolução dos pneus?',
      'Como posso rastrear meu pedido?',
    ])
    expect(perguntas(umaPoliticaDePerguntasFrequentes())).toHaveLength(17)
    expect(perguntas(umaPolitica())).toEqual([])
  })

  test('nivelDasPerguntas() é 2 sem título antes, 3 depois de um H2 e 4 depois de um H3', () => {
    const [pergunta] = umaPoliticaDePerguntasFrequentes().blocos.flatMap((bloco) =>
      bloco.tipo === 'faq' ? bloco.itens : [],
    )
    const politica = umaPolitica({
      blocos: [
        umBloco.faq([pergunta!]),
        umBloco.titulo(2, 'Entrega'),
        umBloco.faq([pergunta!]),
        umBloco.titulo(3, 'Detalhe'),
        umBloco.faq([pergunta!]),
      ],
    })

    expect(nivelDasPerguntas(politica, 0)).toBe(2)
    expect(nivelDasPerguntas(politica, 2)).toBe(3)
    expect(nivelDasPerguntas(politica, 4)).toBe(4)
  })

  test('textoDeContato() devolve o contato da política quando existe', () => {
    expect(textoDeContato(umaPolitica(), CONTATO_PADRAO)?.html).toBe(CONTATO_DE_TROCAS)
  })

  test('sem contato próprio, devolve o texto padrão com os contatos da navegação', () => {
    const texto = textoDeContato(umaPolitica({ contato: null }), CONTATO_PADRAO)

    expect(texto?.html).toBe(
      'Caso tenha alguma dúvida, nossa equipe está à disposição para atender de Segunda-Feira à Sexta-Feira das 08:00 às 17:45 horas através do e-mail contato@tireshop.com.br, telefone (41) 3317-2251 ou WhatsApp (41) 3317-2251.',
    )
  })

  test('sem contato próprio e sem a navegação, não há texto', () => {
    expect(textoDeContato(umaPolitica({ contato: null }), null)).toBeNull()
  })

  test('o texto padrão escapa o que vem da navegação (nunca vira tag)', () => {
    const texto = textoDeContato(umaPolitica({ contato: null }), {
      ...CONTATO_PADRAO,
      email: '<b>x</b>&y',
    })

    expect(texto?.html).toContain('&lt;b&gt;x&lt;/b&gt;&amp;y')
  })

  test('o título "Politica de Garantia" sai como entrou (nenhuma função altera texto)', () => {
    const politica = umaPolitica({ titulo: 'Politica de Garantia' })

    temFaq(politica)
    perguntas(politica)
    nivelDasPerguntas(politica, 0)
    textoDeContato(politica, CONTATO_PADRAO)

    expect(politica.titulo).toBe('Politica de Garantia')
    expect(politica.blocos[0]).toEqual(umaPolitica().blocos[0])
  })
})
