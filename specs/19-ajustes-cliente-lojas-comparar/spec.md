# Spec 19 — Ajustes do cliente: topo da loja no celular e filtros do Comparar

| | |
|---|---|
| Marco | M9 |
| Contexto do domínio | [lojas](../../docs/domain/lojas.md) e [catálogo](../../docs/domain/catalogo.md) |
| Telas do protótipo | `loja.html` (cabeçalho da loja), `comparar.html` (passo "1. Escolha os pneus") |
| ADRs que se aplicam | 0006, 0007 |
| Depende de | Módulos 08, 12 e 17 |

## 1. Objetivo

Atender o e-mail do cliente (Cristofer, TireShop) de 01/12/2026: no celular, o topo da página da
loja ganha o botão "Solicite orçamento", como já existe na Home; no Comparar, o cliente escolhe
largura, altura e aro separadamente (um `select` só de medidas vira número muito grande de opções)
e a lista mostra apenas pneus com estoque.

## 2. Requisitos

| Id | Requisito | RF do PRD |
|---|---|---|
| REQ-19-01 | No celular, o cabeçalho da loja mostra o botão "Solicite orçamento" (o de "Agendar serviço" e as redes continuam só no computador); sem verde de ação. | RF-15 |
| REQ-19-02 | O passo "1. Escolha os pneus" filtra por Largura, Altura e Aro em `select` separados, com opções derivadas das medidas disponíveis e cada um mostrando só o que combina com os outros dois. | RF-11 |
| REQ-19-03 | A lista do seletor traz só pneus com estoque; o pedido leva `disponibilidade=em_estoque` e a lista descarta o que vier sem estoque. | RF-11 |
| REQ-19-04 | O parâmetro novo `disponibilidade` de `GET /produtos` está no OpenAPI, no mock e registrado como proposta ao backend. | RF-11 |

## 3. Critérios de aceite

**CA-19-01 · Topo da loja no celular**
- **Dado** a página `/lojas/curitiba` em 390 px
- **Quando** ela abre
- **Então** o cabeçalho mostra "Solicite orçamento", com o link da loja, e não mostra "Agendar serviço"

**CA-19-02 · Largura, altura e aro**
- **Dado** o Comparar sem escolha
- **Quando** escolho a largura 225
- **Então** a lista só tem pneus 225 e a altura e o aro só oferecem o que existe nessa largura

**CA-19-03 · Só com estoque**
- **Dado** uma resposta da API com um pneu sem estoque
- **Quando** o seletor carrega
- **Então** esse pneu não aparece

## 4. Contratos

`GET /produtos` ganha o parâmetro opcional `disponibilidade` (`em_estoque`): só acrescenta, ninguém
que consome hoje quebra. Sem ele, o comportamento é o atual. A resposta não muda (o item já traz
`disponibilidade`). Proposta ao backend em [pendências](../../docs/pendencias.md#propostas-ao-backend).

## 5. Estados de tela

| Bloco | Com pneus | Sem pneu na combinação |
|---|---|---|
| Lista do seletor | Itens com estoque | "Nenhum pneu com esses filtros. Mude a largura, a altura, o aro, a marca ou o preço." |

## 6. Regras de marca, acessibilidade e SEO do módulo

- O botão do topo da loja usa o estilo escuro (`ts-btn--ink`), nunca o verde de ação (ADR 0006).
- Cada `select` tem `label` visível; alvo de 44 px.

## 7. Fora do escopo

- Paginar o seletor acima de 48 pneus (T-1408).
- Largura, altura e aro como facetas próprias da API (hoje saem do rótulo da faceta `medida`).
