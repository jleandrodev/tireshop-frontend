# syntax=docker/dockerfile:1

# Imagens do projeto. Nada de Node, pnpm ou Python na máquina: tudo roda aqui (ADR 0014).
#   dev      desenvolvimento e testes (Node 22, pnpm e o Chromium do Playwright)
#   build    instala as dependências e roda `nuxt build` (só serve ao runtime)
#   runtime  a imagem de produção: Node 22 slim, a saída do build e nada mais (T-1317)

# A versão do Node vem do .nvmrc: o compose.yaml e o CI a passam como argumento de build.
# O padrão abaixo só vale para um `docker build` avulso e tem de ser igual ao .nvmrc
# (scripts/conferir-ambiente.sh reprova se divergir).
ARG NODE_VERSION=22

# A versão do pnpm tem de bater com o `packageManager` do package.json (a T-0012 confere). Fica
# aqui, antes do primeiro FROM, porque o `dev` e o `build` usam a mesma.
ARG PNPM_VERSION=12.23.0

# ---------------------------------------------------------------------------- dev
# Debian, e não Alpine: o Chromium do Playwright não roda em musl.
FROM node:${NODE_VERSION}-bookworm-slim AS dev

# A versão abaixo tem de bater com o `@playwright/test` do package.json (a T-0012 confere).
ARG PNPM_VERSION
ARG PLAYWRIGHT_VERSION=1.65.1

ENV COREPACK_HOME=/opt/corepack \
    COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
    PLAYWRIGHT_BROWSERS_PATH=/ms-playwright \
    NUXT_TELEMETRY_DISABLED=1

RUN apt-get update \
 # procps (ps): o Stryker (T-0121) usa pra encerrar os processos de teste órfãos; a imagem
 # node:bookworm-slim não traz por padrão.
 && apt-get install -y --no-install-recommends ca-certificates git procps \
 && rm -rf /var/lib/apt/lists/*

# pnpm pelo corepack, na versão fixada.
RUN corepack enable \
 && corepack prepare "pnpm@${PNPM_VERSION}" --activate

# O Chromium e as bibliotecas de sistema dele entram na imagem: o mesmo navegador e as mesmas
# fontes na máquina e no CI (é o que deixa a regressão visual comparável).
RUN npx --yes "playwright@${PLAYWRIGHT_VERSION}" install --with-deps chromium \
 && rm -rf /root/.npm /var/lib/apt/lists/*

# O contêiner roda com o uid de quem chama (compose.yaml), para os arquivos criados na pasta do
# projeto pertencerem ao dev. Por isso estes diretórios aceitam qualquer usuário.
RUN mkdir -p /pnpm/store /app \
 && chmod 1777 /pnpm/store /home/node \
 && chmod -R a+rwX /opt/corepack /ms-playwright
ENV HOME=/home/node

WORKDIR /app
EXPOSE 3000 24678 9323
CMD ["pnpm", "dev"]

# -------------------------------------------------------------------------- build
# Imagem enxuta, sem o Chromium do `dev`: só o que o `nuxt build` precisa.
FROM node:${NODE_VERSION}-bookworm-slim AS build
ARG PNPM_VERSION
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
    NUXT_TELEMETRY_DISABLED=1
RUN corepack enable \
 && corepack prepare "pnpm@${PNPM_VERSION}" --activate
WORKDIR /app
# As dependências primeiro: a camada só refaz quando o package.json ou o lockfile mudam.
# --ignore-scripts: o postinstall (`nuxt prepare`) precisa do código, que ainda não chegou.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --ignore-scripts
COPY . .
# NODE_ENV=production também tira do build as páginas de prova (`/_prova/*`, nuxt.config.ts).
RUN NODE_ENV=production pnpm run build

# ------------------------------------------------------------------------ runtime
# Só a saída do build (.output já traz as dependências de produção que o servidor usa) e as
# fixtures do mock. Nada de tests/, docs/, specs/, node_modules de desenvolvimento nem .env.
# As fixtures entram para a mesma imagem servir de demonstração (NUXT_PUBLIC_API_BASE=/api/mock,
# o padrão) e de backend falso na fumaça; com a API externa, as rotas do mock respondem 404.
FROM node:${NODE_VERSION}-bookworm-slim AS runtime
ENV NODE_ENV=production \
    NUXT_TELEMETRY_DISABLED=1 \
    HOST=0.0.0.0 \
    PORT=3000
WORKDIR /app
# Os arquivos ficam com o root e o processo roda como `node`: a aplicação não reescreve a si mesma.
COPY --from=build /app/.output ./.output
COPY --from=build /app/mocks/fixtures ./mocks/fixtures
USER node
EXPOSE 3000
# A fumaça e o healthcheck usam `/` (rota de saúde própria está fora do escopo da T-1317). A Home
# depende da API: o contêiner fica "unhealthy" quando a API não responde, e é o que se quer saber.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
# Forma exec: o Node é o PID 1 e recebe o SIGTERM direto (o Nitro encerra limpo, com código 0).
CMD ["node", ".output/server/index.mjs"]
