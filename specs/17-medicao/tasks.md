# Tasks 17 — Medição

Spec: [spec.md](spec.md). Ciclo e portões: [../README.md](../README.md).

---

### [x] T-1701 · A medição entra no escopo — 2026-12-04

- **Requisito:** REQ-17-05
- **Camada:** infra
- **Teste primeiro:** `tests/infra/specs.spec.ts`
- **Pronto quando:** RF-28, RF-29, D20 a D22, ADR 0016, spec e tasks.
- **Arquivos:** `docs/prd.md`, `specs/17-medicao/`, `docs/adr/`
- **Depende de:** T-1626

### [x] T-1702 · A escolha de quem visita tem forma — 2026-12-04

- **Requisito:** REQ-17-01
- **Camada:** domínio
- **Teste primeiro:** `layers/shared/domain/consentimento.spec.ts`
- **Pronto quando:** o aceite antigo vale como não decidido.
- **Arquivos:** `layers/shared/domain/`
- **Depende de:** T-1701

### [x] T-1703 · Os eventos têm tipo e porta — 2026-12-04

- **Requisito:** REQ-17-03
- **Camada:** domínio
- **Teste primeiro:** `layers/shared/domain/medicao.spec.ts`
- **Pronto quando:** itens e valor no formato do GA4.
- **Arquivos:** `layers/shared/domain/`
- **Depende de:** T-1701

### [x] T-1704 · Os endereços são saneados — 2026-12-04

- **Requisito:** REQ-17-04
- **Camada:** domínio
- **Teste primeiro:** `layers/shared/domain/saneamento.spec.ts`
- **Pronto quando:** só passam parâmetros conhecidos; o contato sai sem a mensagem.
- **Arquivos:** `layers/shared/domain/`
- **Depende de:** T-1701

### [x] T-1705 · O adaptador escreve no dataLayer — 2026-12-04

- **Requisito:** REQ-17-02, REQ-17-03
- **Camada:** adaptador
- **Teste primeiro:** `layers/shared/adapters/medicao/data-layer.spec.ts`
- **Pronto quando:** Consent Mode v2 e limpeza do `ecommerce`.
- **Arquivos:** `layers/shared/adapters/`
- **Depende de:** T-1702, T-1703

### [x] T-1706 · O GTM só carrega com id e aceite — 2026-12-04

- **Requisito:** REQ-17-02
- **Camada:** adaptador
- **Teste primeiro:** `layers/shared/adapters/medicao/gtm.spec.ts`
- **Pronto quando:** `NUXT_PUBLIC_GTM_ID` vazio não pede nada a ninguém.
- **Arquivos:** `layers/shared/`, `app/plugins/02.medicao.client.ts`, `nuxt.config.ts`
- **Depende de:** T-1704, T-1705

### [x] T-1707 · O aviso pergunta e o rodapé deixa mudar — 2026-12-04

- **Requisito:** REQ-17-01
- **Camada:** ui
- **Teste primeiro:** `layers/shared/ui/AvisoCookies.spec.ts`
- **Pronto quando:** CA-17-01 e CA-17-05.
- **Arquivos:** `layers/shared/ui/`, `app/layouts/`, rodapés
- **Depende de:** T-1702
- **Decisões:** o aviso entra também na loja, sem verde; o link da política passa a aparecer duas vezes lá (rodapé e aviso).

### [x] T-1708 · As páginas e os cliques de contato são medidos — 2026-12-04

- **Requisito:** REQ-17-03, REQ-17-04
- **Camada:** ui
- **Teste primeiro:** `tests/e2e/medicao.spec.ts`
- **Pronto quando:** CA-17-02 e CA-17-04.
- **Arquivos:** `app/plugins/02.medicao.client.ts`
- **Depende de:** T-1706, T-1707
- **Decisões:** um ouvinte só, no documento, mede WhatsApp, telefone e redes.

### [x] T-1709 · A vitrine, o produto e a busca são medidos — 2026-12-04

- **Requisito:** REQ-17-03
- **Camada:** ui
- **Teste primeiro:** `layers/catalogo/ui/composables/use-medicao-da-lista.spec.ts`
- **Pronto quando:** `view_item_list`, `select_item`, `view_item` e `search`.
- **Arquivos:** `layers/catalogo/`, `app/pages/`
- **Depende de:** T-1706
- **Decisões:** o termo de busca é montado das opções escolhidas; o link do card troca de documento, e o `select_item` sai antes.

### [x] T-1710 · O carrinho é medido — 2026-12-04

- **Requisito:** REQ-17-03
- **Camada:** ui
- **Teste primeiro:** `layers/carrinho/ui/composables/use-carrinho.spec.ts`
- **Pronto quando:** CA-17-03; só depois de a API confirmar.
- **Arquivos:** `layers/carrinho/`, `app/pages/cart.vue`
- **Depende de:** T-1709

### [x] T-1711 · As campanhas são medidas — 2026-12-04

- **Requisito:** REQ-17-03
- **Camada:** ui
- **Teste primeiro:** `layers/conteudo/ui/components/CarrosselBanners.spec.ts`
- **Pronto quando:** `view_promotion` e `select_promotion`.
- **Arquivos:** `layers/conteudo/`
- **Depende de:** T-1706
- **Decisões:** só a primeira campanha conta como vista; a troca de slide não.

### [x] T-1712 · Contatos e conta são medidos sem o que foi digitado — 2026-12-04

- **Requisito:** REQ-17-03, REQ-17-04
- **Camada:** ui
- **Teste primeiro:** `layers/relacionamento/ui/components/FormularioNewsletter.spec.ts`
- **Pronto quando:** `generate_lead`, `login` e `sign_up`.
- **Arquivos:** `layers/relacionamento/`, `layers/conta/`
- **Depende de:** T-1706

### [x] T-1713 · O blog é medido — 2026-12-04

- **Requisito:** REQ-17-03, REQ-17-04
- **Camada:** ui
- **Teste primeiro:** `layers/blog/ui/components/AvaliacoesDoArtigo.spec.ts`
- **Pronto quando:** `view_article` e `avaliacao_enviada`.
- **Arquivos:** `layers/blog/`, `app/pages/blog/`
- **Depende de:** T-1706

### [x] T-1714 · O plano, a compra e o contêiner estão documentados — 2026-12-04

- **Requisito:** REQ-17-05
- **Camada:** infra
- **Teste primeiro:** `tests/infra/documentacao.spec.ts`
- **Pronto quando:** todo evento do código está em `docs/tracking.md`.
- **Arquivos:** `docs/tracking.md`
- **Depende de:** T-1713

### [x] T-1715 · A medição funciona de ponta a ponta — 2026-12-04

- **Requisito:** REQ-17-01, REQ-17-02, REQ-17-03, REQ-17-04
- **Camada:** e2e
- **Teste primeiro:** `tests/e2e/medicao.spec.ts`
- **Pronto quando:** CA-17-01 a CA-17-05.
- **Arquivos:** `tests/e2e/`
- **Depende de:** T-1708, T-1710, T-1711, T-1712, T-1714

---

## Pendências

- [cliente D20] **Texto do aviso e da política.** O texto do aviso é provisório; a política de privacidade precisa citar Analytics, anúncios e gravação de sessão.
- [cliente D21] **Compra.** O `purchase` depende do checkout, que é de outro sistema (docs/tracking.md, seção 4).
- [cliente D22] **Contêiner.** Sem o checklist do GTM, os eventos chegam ao `dataLayer` e nenhuma tag nova os lê; o Clarity precisa ser confirmado.
- [cliente D15] **Mapa das lojas.** O mapa continua contatando o Google antes da escolha.
