import { describe, expect, test } from 'vitest'
import { cliqueDeContato, ehRotaDaConta, sanearCaminho } from './saneamento'

// T-1704 · REQ-17-04 (RNF-08)

describe('sanearCaminho', () => {
  test.each([
    ['/', '/'],
    ['/c/pneus?pagina=2&utm_source=x&gclid=y', '/c/pneus?pagina=2&utm_source=x&gclid=y'],
    ['/minha-conta/pedidos/TS-100377', '/minha-conta/pedidos/:numero'],
    ['/entrar?voltar=/minha-conta/pedidos/TS-1', '/entrar'],
    ['/recuperar-senha?email=a%40b.com&token=z', '/recuperar-senha'],
    ['/blog/x#avaliacoes', '/blog/x'],
    ['/comparar?p=1,2', '/comparar?p=1%2C2'],
  ])('%s vira %s', (entrada, saida) => {
    expect(sanearCaminho(entrada)).toBe(saida)
  })
})

describe('ehRotaDaConta', () => {
  test.each(['/entrar', '/recuperar-senha', '/minha-conta', '/minha-conta/dados'])('%s é', (c) => {
    expect(ehRotaDaConta(c)).toBe(true)
  })
  test.each(['/', '/entrega', '/blog/entrar'])('%s não é', (c) => {
    expect(ehRotaDaConta(c)).toBe(false)
  })
})

describe('cliqueDeContato', () => {
  test.each([
    ['tel:+554133172251', 'clique_telefone', 'tel:+554133172251'],
    ['https://wa.me/554133172251?text=Sou%20Joana', 'clique_whatsapp', '554133172251'],
    ['https://api.whatsapp.com/send?phone=554133172251&text=oi', 'clique_whatsapp', '554133172251'],
    ['https://www.instagram.com/tireshop/?igsh=1', 'clique_rede', 'www.instagram.com/tireshop/'],
  ])('%s é %s, sem a mensagem', (href, nome, destino) => {
    expect(cliqueDeContato(href)).toEqual({ nome, destino })
  })

  test.each(['/contato', 'mailto:a@b.com', 'https://exemplo.com/', 'https://nottwitter.com/'])(
    '%s não é contato medido',
    (href) => {
      expect(cliqueDeContato(href)).toBeNull()
    },
  )
})
