# Contexto: Conta (suporte)

Identificar o cliente e mostrar o que é dele: pedidos, dados e endereços (P10 a P14). Os endpoints
são uma **proposta** ao backend ([conta.md](../api/endpoints/conta.md), ADR 0015).

**Dentro:** entrar, criar conta, recuperar senha, sair, visão geral, pedidos e detalhe (caminho,
rastreio, documentos, valores), perfil, troca de senha e endereços.
**Fora:** checkout e pagamento, cancelamento ou troca de pedido pela tela, exclusão da conta, busca
de endereço pelo CEP, pessoa jurídica.

## Modelo

Objetos simples, sem classe própria: só `Dinheiro` e `Imagem` do shared kernel têm tipo próprio, e
por isso o contexto não precisa de redutor novo no payload do SSR.

| Parte | Campos | Regras |
|---|---|---|
| `Sessao` | `cliente: Cliente \| null` | Sem sessão, `cliente` é `null`. |
| `Perfil` | nome, e-mail, `cpfMascarado`, telefone | O CPF inteiro nunca volta da API. |
| `Cadastro` | nome completo, e-mail, CPF (dígitos verificadores), telefone, senha | Senha: 8 caracteres, com letras e números. |
| `EnderecoDaConta` | apelido, destinatário, CEP, rua, número, complemento, bairro, cidade, UF, `principal` | Um principal por conta (decidido pela API). |
| `PedidoResumo` / `Pedido` | número, data, situação, itens, total, documentos; no detalhe: etapas, rastreio, entrega, pagamento | Todos os valores vêm da API; o frontend não soma. |

Situações: aguardando pagamento · em separação · em transporte · entregue · cancelado. Documento com
`url: null` está em preparação.

Erros: os do shared kernel, com `NaoAutorizado` (401) e `ErroDeValidacao` (422).

## Casos de uso

`obterSessao`, `entrar`, `cadastrar`, `sair`, `recuperarSenha`, `obterPerfil`, `salvarPerfil`,
`trocarSenha`, `listarPedidos`, `obterPedido`, `listarEnderecos`, `salvarEndereco`,
`removerEndereco`. Os formulários são validados antes de chamar a porta; a API valida de novo.
A recuperação de senha responde igual exista ou não a conta.

## Porta

`ContaGateway` (`layers/conta/domain/portas.ts`), implementada por `http-conta-gateway.ts`.

## Telas

`/entrar`, `/recuperar-senha`, `/minha-conta`, `/minha-conta/pedidos`,
`/minha-conta/pedidos/[numero]`, `/minha-conta/dados`, `/minha-conta/enderecos`. Todas `noindex`,
fora do sitemap e sem cache compartilhado.
