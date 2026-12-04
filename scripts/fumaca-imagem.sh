#!/usr/bin/env sh
# T-1317 · REQ-13-17 · CA-13-13: a imagem de produção sobe sozinha, responde e encerra limpo.
#
#   sh scripts/fumaca-imagem.sh
#
# Constrói o alvo `runtime` e sobe dois contêineres dele numa rede só deles:
#   api  a própria imagem no modo demonstração (mock interno ligado), fazendo o papel do backend
#   app  a imagem com NUXT_PUBLIC_API_BASE apontando para a api, isto é, para outra origem
# e confere na api que `/` responde 200 mesmo com um Host/porta que o contêiner não alcança; e no
# app: `/` responde 200; `/api/mock/navegacao` responde 404 (mock desligado); o processo não é
# root; o PID 1 é o Node; e, depois do `docker stop` (SIGTERM), o código de saída é 0. As
# requisições saem de dentro do contêiner: nenhuma porta é publicada na máquina.
#
# Com FUMACA_IMAGEM=<tag>, usa uma imagem já construída (é o que o CI e o CD fazem, depois do
# build com cache) em vez de construir.
set -eu

cd "$(dirname "$0")/.."

sufixo="$$"
rede="tireshop-fumaca-$sufixo"
api="tireshop-fumaca-api-$sufixo"
app="tireshop-fumaca-app-$sufixo"

passo() { printf '\n==> %s\n' "$1"; }
falha() {
  printf 'FALHOU: %s\n' "$1" >&2
  printf -- '--- log do app ---\n' >&2
  docker logs "$app" >&2 2>&1 || true
  exit 1
}

limpar() {
  docker rm -f "$app" "$api" > /dev/null 2>&1 || true
  docker network rm "$rede" > /dev/null 2>&1 || true
}
trap limpar EXIT
trap 'exit 130' INT TERM

if [ -n "${FUMACA_IMAGEM:-}" ]; then
  imagem="$FUMACA_IMAGEM"
  passo "usa a imagem já construída $imagem"
else
  imagem="tireshop-frontend:fumaca"
  NODE_VERSION="$(tr -d 'v[:space:]' < .nvmrc)"
  passo "constrói o alvo runtime (Node $NODE_VERSION)"
  docker build --target runtime --build-arg "NODE_VERSION=$NODE_VERSION" -t "$imagem" .
fi

# Código HTTP de uma URL, pedido de dentro de um contêiner (a imagem não tem curl; tem o Node).
status() {
  docker exec "$1" node -e "fetch(process.argv[1], { redirect: 'manual' }).then((r) => console.log(r.status), () => console.log(0))" "$2"
}

# Espera o servidor responder qualquer coisa (até 60 s).
esperar() {
  i=0
  while [ "$(status "$1" http://127.0.0.1:3000/api/mock/navegacao 2> /dev/null || echo 0)" = 0 ]; do
    i=$((i + 1))
    [ "$i" -le 60 ] || falha "$1 não respondeu em 60 s"
    sleep 1
  done
}

passo "sobe a api falsa (a mesma imagem, com o mock interno) e o app apontando para ela"
docker network create "$rede" > /dev/null
docker run -d --name "$api" --network "$rede" "$imagem" > /dev/null
docker run -d --name "$app" --network "$rede" \
  -e "NUXT_PUBLIC_API_BASE=http://$api:3000/api/mock" "$imagem" > /dev/null
esperar "$api"
esperar "$app"

passo "a api falsa serve o mock (sem isso, o 404 abaixo não provaria nada)"
codigo="$(status "$api" http://127.0.0.1:3000/api/mock/navegacao)"
[ "$codigo" = 200 ] || falha "/api/mock/navegacao na api respondeu $codigo, esperado 200"
echo "ok: 200"

passo "/ responde 200 com a API externa"
codigo="$(status "$app" http://127.0.0.1:3000/)"
[ "$codigo" = 200 ] || falha "/ respondeu $codigo, esperado 200"
echo "ok: 200"

# T-1437 · REQ-14-07: no modo demonstração (mock interno, base relativa), o servidor renderiza a
# Home mesmo quando o endereço pedido não é alcançável de dentro do contêiner (porta publicada
# diferente da interna, como no `compose --profile prod`). Pedido com `node:http`, que deixa
# escolher o Host.
passo "/ responde 200 com o mock interno, pedido por um Host que o contêiner não alcança"
codigo="$(docker exec "$api" node -e "require('node:http').get({ host: '127.0.0.1', port: 3000, path: '/', headers: { host: 'loja.invalid:3001' } }, (r) => { console.log(r.statusCode); r.resume() }).on('error', () => console.log(0))")"
[ "$codigo" = 200 ] || falha "/ com Host loja.invalid:3001 respondeu $codigo, esperado 200"
echo "ok: 200"

# T-1444, T-1449, T-1439 · REQ-14-13, REQ-14-18, REQ-14-09: as áreas novas sobem na imagem; a conta
# sem sessão redireciona ao login.
for caso in /cart:200 /contato:200 /entrar:200 /minha-conta:302; do
  caminho="${caso%:*}"
  esperado="${caso#*:}"
  passo "$caminho responde $esperado com a API externa"
  codigo="$(status "$app" "http://127.0.0.1:3000$caminho")"
  [ "$codigo" = "$esperado" ] || falha "$caminho respondeu $codigo, esperado $esperado"
  echo "ok: $esperado"
done

passo "/api/mock/navegacao responde 404 (o mock desliga com a API externa)"
codigo="$(status "$app" http://127.0.0.1:3000/api/mock/navegacao)"
[ "$codigo" = 404 ] || falha "/api/mock/navegacao respondeu $codigo, esperado 404"
echo "ok: 404"

passo "o processo não é root e o Node é o PID 1"
uid="$(docker exec "$app" id -u)"
[ "$uid" != 0 ] || falha "o contêiner roda como root"
echo "ok: uid $uid"
pid1="$(docker exec "$app" cat /proc/1/comm)"
[ "$pid1" = node ] || falha "o PID 1 é \"$pid1\", esperado node"
echo "ok: PID 1 = node"

passo "docker stop (SIGTERM) encerra com código 0"
docker stop -t 15 "$app" > /dev/null
saida="$(docker inspect -f '{{.State.ExitCode}}' "$app")"
[ "$saida" = 0 ] || falha "o contêiner saiu com código $saida, esperado 0"
echo "ok: código 0"

printf '\nFumaça da imagem: tudo certo (%s).\n' "$imagem"
