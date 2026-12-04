<script setup lang="ts">
import { computed } from 'vue'
import '~/assets/css/formularios.css'
import '~/assets/css/conta.css'
import { formatarData, linkDoWhatsapp, rotas } from '~~/layers/shared'
import { useConta, type ErroDaConta, type Pedido } from '~~/layers/conta'
import { useNavegacao } from '~~/layers/conteudo'

// T-1441 · REQ-14-11 (P13): um pedido — situação e caminho, documentos, pneus, entrega, pagamento
// e ajuda. Todos os valores são os da API.
definePageMeta({ middleware: 'conta' })

const route = useRoute()
const router = useRouter()
const numero = String(route.params.numero ?? '')
useCabecaPrivada(`Pedido ${numero}`, rotas.pedido(numero))

const { navegacao } = useNavegacao()
const { obterPedido } = useConta()

const busca = useAsyncData<{ pedido: Pedido | null; erro: ErroDaConta | null }>(
  `conta:pedido:${numero}`,
  async () => {
    const resultado = await obterPedido(numero)
    return resultado.ok
      ? { pedido: resultado.valor, erro: null }
      : { pedido: null, erro: resultado.erro }
  },
)
await busca
if (busca.data.value?.erro?.tipo === 'NaoEncontrado') {
  throw createError({ statusCode: 404, statusMessage: 'Página não encontrada' })
}
const pedido = computed(() => busca.data.value?.pedido ?? null)
const erro = computed(() => busca.data.value?.erro ?? null)
useSessaoExpirada(() => erro.value)

const ajuda = computed(() =>
  navegacao.value
    ? `${linkDoWhatsapp(navegacao.value.contato.whatsapp)}?text=${encodeURIComponent(`Olá! Preciso de ajuda com o pedido ${numero}.`)}`
    : null,
)
</script>

<template>
  <div class="ts-container ts-pagina">
    <Migalhas
      :migalhas="[
        { rotulo: 'Minha conta', href: rotas.minhaConta() },
        { rotulo: 'Meus pedidos', href: rotas.meusPedidos() },
        { rotulo: numero, href: null },
      ]"
    />
    <CascaDaConta :titulo="`Pedido ${numero}`" @saiu="router.push(rotas.entrar())">
      <Esqueleto v-if="busca.status.value === 'pending'" largura="100%" :altura="420" />
      <EstadoDeErro v-else-if="erro" :erro="erro" @tentar="busca.refresh()" />
      <template v-else-if="pedido">
        <section class="ts-conta__bloco" aria-labelledby="t-situacao">
          <div class="ts-conta__titulo-linha">
            <h2 id="t-situacao">Situação</h2>
            <SituacaoDoPedido :situacao="pedido.situacao" />
          </div>
          <p>
            Feito em {{ formatarData(pedido.feitoEm, { ano: true }) }}.
            <template v-if="pedido.situacao === 'entregue' && pedido.entregueEm">
              Entregue em {{ formatarData(pedido.entregueEm) }}.
            </template>
            <template v-else-if="pedido.previsaoDeEntrega">
              Previsão de chegada: <strong>{{ formatarData(pedido.previsaoDeEntrega) }}</strong>.
            </template>
          </p>
          <LinhaDoTempo :etapas="pedido.etapas" />
          <p v-if="pedido.rastreio" class="ts-rastreio">
            <Icone nome="truck" />
            <span
              >{{ pedido.rastreio.transportadora }} · código
              <strong class="ts-num">{{ pedido.rastreio.codigo }}</strong></span
            >
            <a
              v-if="pedido.rastreio.url"
              class="ts-link"
              :href="pedido.rastreio.url"
              target="_blank"
              rel="noopener noreferrer"
              >Rastrear na transportadora</a
            >
          </p>
        </section>

        <section class="ts-conta__bloco" aria-labelledby="t-documentos">
          <h2 id="t-documentos">Documentos</h2>
          <DocumentosDoPedido
            v-if="pedido.documentos.length > 0"
            :documentos="pedido.documentos"
            :numero="pedido.numero"
          />
          <p v-else>Este pedido não tem documentos.</p>
        </section>

        <section class="ts-conta__bloco" aria-labelledby="t-pneus">
          <h2 id="t-pneus">Pneus do pedido</h2>
          <ul class="ts-pedido__itens ts-pedido__itens--detalhe">
            <li v-for="item in pedido.itens" :key="item.produtoId">
              <img :src="item.imagem.src" alt="" width="72" height="64" decoding="async" />
              <p>
                <strong>{{ item.medida }}</strong>
                <NuxtLink v-if="item.href" class="ts-link" :to="item.href">{{
                  item.nome
                }}</NuxtLink>
                <span v-else>{{ item.nome }}</span>
                <span>Quantidade: {{ item.quantidade }}</span>
              </p>
              <span class="ts-num">{{ item.subtotal.formatar() }}</span>
            </li>
          </ul>
        </section>

        <div class="ts-conta__par">
          <section class="ts-conta__bloco" aria-labelledby="t-entrega">
            <h2 id="t-entrega">
              {{ pedido.entrega.tipo === 'oficina' ? 'Oficina conveniada' : 'Entrega' }}
            </h2>
            <p>
              <strong>{{ pedido.entrega.nome }}</strong>
            </p>
            <p v-for="linha in pedido.entrega.linhas" :key="linha">{{ linha }}</p>
            <p v-if="pedido.entrega.tipo === 'oficina'" class="ts-form__nota">
              A montagem é combinada e paga direto com a oficina.
            </p>
          </section>
          <section class="ts-conta__bloco" aria-labelledby="t-pagamento">
            <h2 id="t-pagamento">Pagamento</h2>
            <p>
              <strong>{{ pedido.pagamento.forma }}</strong> · {{ pedido.pagamento.detalhe }}
            </p>
            <dl class="ts-valores">
              <div>
                <dt>Pneus</dt>
                <dd class="ts-num">{{ pedido.pagamento.produtos.formatar() }}</dd>
              </div>
              <div>
                <dt>Frete</dt>
                <dd class="ts-num">
                  {{
                    pedido.pagamento.frete.centavos === 0
                      ? 'Grátis'
                      : pedido.pagamento.frete.formatar()
                  }}
                </dd>
              </div>
              <div v-if="pedido.pagamento.desconto.centavos > 0">
                <dt>Desconto</dt>
                <dd class="ts-num">− {{ pedido.pagamento.desconto.formatar() }}</dd>
              </div>
              <div class="ts-valores__total">
                <dt>Total</dt>
                <dd class="ts-num">{{ pedido.pagamento.total.formatar() }}</dd>
              </div>
            </dl>
          </section>
        </div>

        <section class="ts-conta__ajuda" aria-labelledby="t-ajuda">
          <h2 id="t-ajuda">Precisa de ajuda com este pedido?</h2>
          <a v-if="ajuda" class="ts-btn ts-btn--whatsapp" :href="ajuda"
            ><Icone nome="whatsapp" />Falar no WhatsApp</a
          >
          <a class="ts-link" :href="rotas.politica('trocas-e-devolucoes')">Trocas e devoluções</a>
          <a class="ts-link" :href="rotas.politica('garantia')">Garantia</a>
        </section>
      </template>
    </CascaDaConta>
  </div>
</template>
