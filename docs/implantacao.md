# Implantação

Como pegar a imagem de produção que o CI aprovou, rodá-la e voltar a uma versão anterior. Onde ela
roda (servidor, orquestrador, CDN na frente) é decisão do TI do cliente (premissa P6 do PRD).

## De onde vem a imagem

- O `Dockerfile` tem o alvo `runtime`: Node 22 slim, só a saída do build (`.output`) e as fixtures do
  mock (`mocks/fixtures`, para o modo demonstração). Roda como o usuário `node`, com o Node como PID 1,
  e encerra com código 0 ao receber SIGTERM (T-1317).
- A cada commit na `main`, quando o workflow **CI** termina com sucesso, o workflow **CD**
  (`.github/workflows/cd.yml`) constrói o `runtime`, roda `scripts/fumaca-imagem.sh` e publica a
  mesma imagem em `ghcr.io/<dono>/<repositório>` (em minúsculas) com duas tags (T-1318):
  - o SHA completo do commit (`ghcr.io/jleandrodev/tireshop-frontend:<sha>`), que nunca muda;
  - `latest`, que acompanha o último commit aprovado.
- CI reprovado não gera publicação. Para republicar a `main` à mão: Actions → CD → _Run workflow_.

Use a tag do SHA em produção. `latest` serve para demonstração; não diz qual versão está no ar.

## Puxar e rodar

```sh
docker pull ghcr.io/jleandrodev/tireshop-frontend:<sha>

docker run -d --name tireshop -p 80:3000 --restart unless-stopped \
  -e NUXT_PUBLIC_API_BASE=https://api.tireshop.com.br \
  -e NUXT_PUBLIC_SITE_URL=https://www.tireshop.com.br \
  -e NUXT_PUBLIC_INDEXAVEL=true \
  ghcr.io/jleandrodev/tireshop-frontend:<sha>
```

Se o pacote no GHCR for privado, antes: `docker login ghcr.io` com um token que tenha `read:packages`.

A aplicação escuta na porta 3000 do contêiner. As variáveis são lidas na partida (não há rebuild):

| Variável | Padrão | O que faz |
|---|---|---|
| `NUXT_PUBLIC_API_BASE` | `/api/mock` | Base da API. `/api/mock` liga o mock interno (modo demonstração); qualquer outro valor o desliga, e as rotas `/api/mock/**` respondem 404. Em produção, a URL da API real. |
| `NUXT_PUBLIC_API_TEMPO_LIMITE_MS` | `8000` | Tempo limite das chamadas à API, no servidor e no navegador. |
| `NUXT_PUBLIC_SITE_URL` | `http://localhost:3000` | Origem pública do site, sem barra no fim: canônicas, sitemap e dados estruturados. |
| `NUXT_PUBLIC_INDEXAVEL` | `false` | `true` só no domínio de produção. Fora dele, toda página sai com `noindex, nofollow` e o `robots.txt` bloqueia tudo. |
| `NUXT_PUBLIC_URL_DO_CARRINHO` | `/cart` | Destino de "Ir para o carrinho" no minicart. |
| `NUXT_PUBLIC_URL_DO_CHECKOUT` | vazio | Destino de "Finalizar compra" (o checkout é de outro sistema). Vazio, o botão avisa que o pagamento não está ligado. |
| `NUXT_PUBLIC_GTM_ID` | vazio | Contêiner do Google Tag Manager. Vazio, nada é enviado a terceiros; preencher só na virada ([tracking.md](tracking.md)) |

No modo demonstração há uma conta fictícia; a tela de login não a mostra, e o acesso é enviado nas
instruções a quem vai validar (ADR 0015).

Para ver a imagem localmente, no modo demonstração, em `http://localhost:3001`:

```sh
docker compose --profile prod up --build app-prod
```

## Saúde

A imagem tem `HEALTHCHECK`: a cada 30 s pede `/` de dentro do contêiner e espera 2xx (tolera 20 s de
partida e três falhas seguidas). A Home depende da API, então o contêiner fica `unhealthy` também
quando a API não responde. Para ver: `docker inspect -f '{{.State.Health.Status}}' tireshop`.

Para parar, `docker stop` (SIGTERM): o servidor fecha as conexões e sai com código 0.

## Voltar a uma versão anterior

1. Ache o SHA da versão boa: no histórico da `main` (`git log --oneline main`) ou na lista de versões
   do pacote no GitHub (Packages → tireshop-frontend).
2. Puxe e suba essa tag no lugar da atual, com as mesmas variáveis:

   ```sh
   docker pull ghcr.io/jleandrodev/tireshop-frontend:<sha-anterior>
   docker stop tireshop && docker rm tireshop
   docker run -d --name tireshop -p 80:3000 --restart unless-stopped \
     -e NUXT_PUBLIC_API_BASE=... -e NUXT_PUBLIC_SITE_URL=... -e NUXT_PUBLIC_INDEXAVEL=true \
     ghcr.io/jleandrodev/tireshop-frontend:<sha-anterior>
   ```

3. Corrija na `main` por pull request. O `latest` volta a andar no próximo commit aprovado; até lá,
   ele aponta para a versão com defeito, por isso produção não usa `latest`.
