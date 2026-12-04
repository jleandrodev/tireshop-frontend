# Spec 15 — Marcas e menu

| | |
|---|---|
| Marco | M7 |
| Contexto do domínio | [Catálogo](../../docs/domain/catalogo.md), [Conteúdo](../../docs/domain/conteudo.md) e o [shared kernel](../../docs/domain/shared-kernel.md) |
| Telas do protótipo | `categoria-*.html` (a página de marca), `home.html` (carrossel de marcas) |
| ADRs que se aplicam | 0003, 0008, 0011 |
| Depende de | Módulos 00 a 14 |

## 1. Objetivo

Toda marca vendida tem página própria, alcançável pelo menu e pelo carrossel da Home, e as URLs de
marca do site atual continuam valendo. "Oficinas Conveniadas" sai do menu principal.

## 2. Requisitos

| Id | Requisito | RF do PRD |
|---|---|---|
| REQ-15-01 | As 17 marcas têm a página `/c/<slug>`, do tipo marca, com H1, migalhas e metadados. | RF-23, RNF-01 |
| REQ-15-02 | Marca sem pneu no catálogo mostra um estado vazio próprio, com o filtro e o WhatsApp, e fica `noindex, follow`. | RF-23, RNF-06 |
| REQ-15-03 | O mega menu, o menu do celular e o carrossel da Home levam à página de cada marca, com link interno. | RF-23, RF-01, RF-17 |
| REQ-15-04 | "Oficinas Conveniadas" não aparece no menu principal. | RF-01 |
| REQ-15-05 | `/3/<id>/<Nome>`, a URL de marca do site atual, responde 301 para a página nova, mantendo a consulta. | RF-23, RNF-01 |

## 3. Critérios de aceite

**CA-15-01 · Página de marca**
- **Dado** `/c/fortune`
- **Quando** a página abre
- **Então** vejo o H1 "Pneus Fortune" e só pneus Fortune

**CA-15-02 · Marca sem pneus**
- **Dado** `/c/pirelli`, sem pneus no mock
- **Quando** a página abre
- **Então** leio "Ainda não há pneus Pirelli no site", com o botão do WhatsApp, e a página é `noindex`

**CA-15-03 · Links**
- **Dado** o menu de marcas (computador ou celular) ou o carrossel da Home
- **Quando** toco numa marca
- **Então** chego à página dela, na mesma aba

**CA-15-04 · URL antiga**
- **Dado** `/3/22/Hankook`
- **Quando** o servidor responde
- **Então** é 301 para `/c/hankook`

**CA-15-05 · Menu**
- **Dado** qualquer página do site
- **Quando** olho o menu principal
- **Então** não há "Oficinas Conveniadas"

## 4. Contratos

| Endpoint | Schema | Usado para |
|---|---|---|
| `GET /navegacao` | `Navegacao` (contrato sem mudança; `marcas[].href` preenchido) | Menus e carrossel |
| `GET /categorias/{slug}` | `Categoria` (contrato sem mudança) | Página de marca |

## 5. Estados de tela

| Bloco | Carregando | Sucesso | Vazio | Erro |
|---|---|---|---|---|
| Vitrine da marca | No servidor, não há | Grade | Texto próprio e WhatsApp | "Tentar de novo" |

## 6. Regras de marca, acessibilidade e SEO do módulo

- Marca sem pneu é `noindex, follow`; com pneu, indexável.
- Os links de marca têm alvo de 44 px e nome acessível.

## 7. Fora do escopo

- Textos de apoio e perguntas por marca (vêm da API quando o cliente os tiver).
- A marca Constellation, que existe no site atual e não está no menu (dúvida D16).
