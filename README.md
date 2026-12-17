# TireShop Frontend (Nuxt)

Frontend do novo e-commerce da TireShop, em Nuxt, entregue pela N1 para o time de TI da TireShop.
O backend é do cliente. Este repositório entrega **só o frontend**, que consome uma API descrita em
[docs/api/](docs/api/README.md). Enquanto a API real não existe, um servidor de mocks responde no
mesmo formato, e trocar um pelo outro é mudar uma variável de ambiente.

> **Estado em 02/12/2026:** os módulos 00 a 13 estão implementados. O que depende do cliente ou do
> backend real está em [docs/entrega.md](docs/entrega.md) e [docs/pendencias.md](docs/pendencias.md).

## Como rodar

Só é preciso **Docker**. Node, pnpm e o navegador dos testes ficam nas imagens do projeto
([ADR 0014](docs/adr/0014-conteiner-ci-progressivo-e-main-protegida.md)).

```sh
sh scripts/conferir-ambiente.sh    # constrói a imagem e confere o ambiente
bin/pnpm install                   # instala as dependências
bin/pnpm dev                       # http://localhost:3000, com o servidor de mocks
```

`bin/pnpm <comando>` roda `pnpm <comando>` dentro do contêiner, com o seu usuário: os arquivos criados na pasta são
seus. No VS Code, "Reopen in Container" usa o mesmo ambiente (`.devcontainer/`).

### Variáveis de ambiente

Todas têm padrão ([.env.example](.env.example)) e são lidas na partida, sem novo build.

| Variável | Padrão | Para quê |
|---|---|---|
| `NUXT_PUBLIC_API_BASE` | `/api/mock` | Base da API. Externa = mock interno desligado |
| `NUXT_PUBLIC_API_TEMPO_LIMITE_MS` | `8000` | Tempo limite do cliente HTTP, em milissegundos |
| `NUXT_PUBLIC_SITE_URL` | `http://localhost:3000` | Origem usada na canônica, no JSON-LD, no sitemap e no `robots.txt` |
| `NUXT_PUBLIC_INDEXAVEL` | `false` | `true` só em produção: libera a indexação |
| `NUXT_PUBLIC_URL_DO_CARRINHO` | `/cart` | Destino de "Ir para o carrinho" no minicart |
| `NUXT_PUBLIC_URL_DO_CHECKOUT` | vazio | Destino de "Finalizar compra" (checkout fora deste repositório) |
| `NUXT_PUBLIC_GTM_ID` | vazio | Contêiner do Google Tag Manager; só carrega depois do aceite ([docs/tracking.md](docs/tracking.md)) |

## Como testar

```sh
bin/pnpm format:check
bin/pnpm lint
bin/pnpm lint:marca
bin/pnpm typecheck
bin/pnpm test                      # unidade, adaptador, contrato, componente e specs
bin/pnpm test:cobertura            # 90% em domínio e aplicação, por contexto
bin/pnpm test:e2e                  # Playwright, 1440 px e 390 px, com o mock
bin/pnpm test:e2e:producao         # o CLS das páginas-modelo, contra o build de produção
bin/pnpm test:e2e:backend-externo  # a mesma suíte, com a API em outra porta
bin/pnpm test:visual               # comparação com as capturas do protótipo
bin/pnpm lighthouse                # Lighthouse em modo aviso (relatório em .lighthouseci/)
bin/pnpm entrega:conferir          # CA-13-12: roda as provas e imprime o checklist da entrega
```

O que cada nível cobre está em [docs/testing.md](docs/testing.md).

### Teste manual com leitor de tela (antes de publicar)

Com NVDA + Firefox (Windows) e VoiceOver + Safari (iPhone ou Mac), sem usar o mouse:

1. Home: o primeiro Tab lê "Pular para o conteúdo"; os títulos (tecla H) formam o índice da página.
2. Mega menu de departamentos: abre, anuncia o estado aberto/fechado e fecha com Esc.
3. Busca de pneu: cada campo tem rótulo; as guias anunciam a selecionada; buscar leva à listagem.
4. Listagem: os filtros anunciam o que está marcado e o total de resultados.
5. Produto: preço, disponibilidade e etiqueta do INMETRO são lidos; o CEP anuncia o resultado.
6. Comprar: o minicart abre como diálogo, anuncia o item e devolve o foco ao botão ao fechar.
7. Newsletter e Avise-me: o erro de campo e a confirmação são anunciados.
8. Página de loja: telefone, horário e rota são lidos com o nome da loja.

## Como implantar

A cada commit aprovado na `main`, a imagem de produção é publicada no GHCR. Como puxar, rodar,
conferir a saúde e voltar uma versão está em [docs/implantacao.md](docs/implantacao.md). Para ver o
modo de produção na máquina (http://localhost:3001, em modo demonstração):

```sh
docker compose --profile prod up --build app-prod
```

## Como ligar o backend real

1. Implemente o contrato de [docs/api/](docs/api/README.md) ([openapi.yaml](docs/api/openapi.yaml)).
2. Suba a aplicação com `NUXT_PUBLIC_API_BASE=https://sua-api/v1`. Nenhum código muda.
3. **CORS** (API em outro domínio): `Access-Control-Allow-Origin` com a origem exata do site (não
   `*`), `Access-Control-Allow-Credentials: true`, métodos `GET, POST, PUT, PATCH, DELETE, OPTIONS`
   e cabeçalhos `content-type, accept`. O carrinho e a conta usam cookie de sessão (`HttpOnly`, e
   `SameSite=None; Secure` se os domínios forem de sites diferentes; a conta é uma proposta, ADR 0015).
4. **Cache:** mande `Cache-Control` e, se possível, `ETag`, com os tempos sugeridos em
   [docs/api/README.md](docs/api/README.md).
5. **Não vai para produção:** as rotas de mock (`/api/mock/**`) respondem 404 quando a API é externa;
   os parâmetros `_falha` e `_atraso` e a variável `MOCK_CORS_ORIGENS` (CORS do mock, usada só nos
   testes) não devem ser configurados.

## Como uma mudança chega à `main`

A `main` é protegida: **uma task, uma branch, um pull request, um commit** (squash). O merge só
libera com dois checks verdes: `CI ok`, que agrega todos os jobs do
[ci.yml](.github/workflows/ci.yml), e `Título do PR`, que confere Conventional Commits em inglês,
com o id da task no escopo (`feat(T-0304): filter the listing by rim size`). O CI cresce com o projeto: cada verificação entra na task que a
cria (a tabela está no [roadmap](specs/roadmap.md)). Depois de criar o repositório no GitHub, a
proteção se aplica com `sh scripts/aplicar-ruleset.sh`.

## Como este repositório funciona

O projeto é **guiado por especificação** e desenvolvido com **TDD**, em pares humano + IA:

```
docs/   →  o porquê e o como (PRD, arquitetura, decisões, domínio, contratos)
specs/  →  o quê, em ordem (um módulo por pasta: requisitos + tasks)
código  →  só existe para fazer um teste aprovado passar
```

### Implementar uma feature nova (SDD)

No Claude Code, dentro desta pasta:

```
/sdd-orquestrador "O carrinho deve avisar quanto falta para o frete grátis"
```

O orquestrador escreve o PRD e para para você validar. Aprovado, ele gera a spec, valida a spec contra
o PRD e desenvolve task a task (teste falhando, código mínimo, code review, commit) até o PR. As skills
ficam em [.claude/skills/](.claude/skills/).

### O ciclo dos módulos 00 a 21

Cada task passa por cinco portões, e a IA **para** em cada um que pede aprovação:

| # | Portão | Quem age | Sai com |
|---|---|---|---|
| 1 | **Vermelho** | IA escreve só o teste, roda e mostra a falha | teste falhando pelo motivo certo |
| 2 | **Revisão do teste** | Dev lê, ajusta e aprova | teste aprovado |
| 3 | **Verde** | IA escreve o mínimo de código para passar | suíte verde |
| 4 | **Refatoração** | IA propõe e aplica, com a suíte verde | código limpo, suíte verde |
| 5 | **Fechamento** | Dev aprova; a task é marcada em `tasks.md`; a IA sugere os commits e o dev commita e abre o PR | task concluída, CI verde |

Para começar, o dev só diz **"vamos para a próxima task"**. O agente sabe onde estão as tasks, informa
qual é a próxima e conduz o ciclo: tudo isso está no [AGENTS.md](AGENTS.md), que ele carrega em toda
sessão. As frases do dia a dia estão em [prompts/01-dia-a-dia.md](prompts/01-dia-a-dia.md).

## Por onde ler

| Você é | Leia nesta ordem |
|---|---|
| **Dev de backend** (vai construir a API) | [docs/api/README.md](docs/api/README.md) → [docs/api/openapi.yaml](docs/api/openapi.yaml) → [docs/api/endpoints/](docs/api/endpoints/) → [docs/api/examples/](docs/api/examples/) |
| **Dev de frontend** (vai desenvolver com a IA) | [docs/prd.md](docs/prd.md) → [docs/architecture.md](docs/architecture.md) → [docs/domain/](docs/domain/context-map.md) → [specs/README.md](specs/README.md) → [specs/roadmap.md](specs/roadmap.md) |
| **Quem decide** (líder técnico) | [docs/prd.md](docs/prd.md) → [docs/adr/](docs/adr/README.md) → [specs/roadmap.md](specs/roadmap.md) |
| **Quem vai iniciar outro projeto assim** | [prompts/00-kickoff-spec-driven-tdd.md](prompts/00-kickoff-spec-driven-tdd.md) |

## Mapa da pasta

```
tireshop-frontend/
├── README.md            este arquivo
├── AGENTS.md            o agente: como achar a próxima task, ciclo de TDD, portões, proibições
├── CLAUDE.md            aponta para o AGENTS.md (carregado automaticamente pelo Claude Code)
├── Dockerfile           imagens: dev (Node 22, pnpm, Chromium), build e runtime (produção)
├── compose.yaml         o ambiente de desenvolvimento; compose.discovery.yaml monta as origens do protótipo
├── bin/pnpm             roda o pnpm dentro do contêiner
├── scripts/             conferência do ambiente, ruleset, mocks, lighthouse, fumaça e entrega
├── .github/             CI, título do PR, ruleset da main, Dependabot e modelo de PR
├── prompts/             esqueleto de kickoff (reutilizável) e as frases do dia a dia
├── docs/
│   ├── prd.md           escopo, fora de escopo e critérios de aceite da entrega
│   ├── architecture.md  camadas, regras de dependência, padrões e antipadrões
│   ├── adr/             decisões de arquitetura, uma por arquivo
│   ├── domain/          DDD tático: linguagem ubíqua, mapa de contextos, um arquivo por contexto
│   ├── api/             contratos para o backend: convenções, OpenAPI, endpoints e exemplos
│   ├── design/          protótipo → componentes, rotas, tokens e regras de marca
│   └── testing.md       pirâmide de testes e definição de pronto
└── specs/
    ├── README.md        como o ciclo funciona e o modelo de spec e de task
    ├── roadmap.md       marcos, ordem e dependências
    ├── _templates/      modelos de spec e de task
    └── NN-<modulo>/     spec.md + tasks.md de cada módulo
```

## Fonte de verdade visual

O protótipo em alta fidelidade, validado com o cliente, é a referência de layout e comportamento:
https://tireshop.homolog.live/prototipos/

Os arquivos-fonte dele (templates, CSS, JS e dados) ficam no repositório de discovery da N1, em `ui/`
e `tools/hifi/`. O mapa de cada tela do protótipo para componentes e rotas está em
[docs/design/mapa-prototipo.md](docs/design/mapa-prototipo.md).

## Glossário rápido

| Termo | Significa |
|---|---|
| **Contexto** | Contexto delimitado do DDD: uma área do negócio com modelo e linguagem próprios (Catálogo, Lojas físicas…). |
| **Porta** | Interface que o domínio ou a aplicação define para falar com o mundo de fora (ex.: `ProdutoRepository`). |
| **Adaptador** | Implementação de uma porta (ex.: `HttpProdutoRepository`, que chama a API). |
| **DTO** | Formato do dado no fio (JSON da API). Nunca passa do adaptador para dentro. |
| **Fixture** | JSON de exemplo que o servidor de mocks devolve. É o mesmo de `docs/api/examples/`. |
| **Portão** | Ponto do ciclo em que a IA para e espera o dev. |
