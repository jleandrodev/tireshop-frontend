<script setup lang="ts">
import { computed } from 'vue'
import '~/assets/css/institucional.css'
import '~/assets/css/formularios.css'
import '~/assets/css/contato.css'
import {
  formatarNumeroDeWhatsapp,
  formatarTelefone,
  linkDeTelefone,
  linkDoWhatsapp,
  rotas,
  useMetadados,
  useOrigemDoSite,
} from '~~/layers/shared'
import {
  metadadosDoContato,
  perguntas,
  textoDeContato,
  useConteudo,
  useNavegacao,
  type Politica,
} from '~~/layers/conteudo'
import { CartaoLoja, useLojasDoSite } from '~~/layers/lojas'

// T-1449 · REQ-14-18 (P25): "Fale com a gente" — WhatsApp em destaque, telefone, e-mail,
// formulário, lojas e perguntas frequentes. Fina: Conteúdo dá os canais e as perguntas (as da
// política de perguntas frequentes), Lojas dá os cartões, Relacionamento dá o formulário. Falha
// de uma fonte esconde só o bloco dela: o formulário sempre aparece.
//
// `useNavegacao()` vem antes de qualquer `await` (reaproveita a busca do layout).
const PERGUNTAS_NA_PAGINA = 6
const SLUG_DAS_PERGUNTAS = 'perguntas-frequentes'

const { navegacao } = useNavegacao()
const { obterPolitica } = useConteudo()
const { lojas, pronto } = useLojasDoSite()

const busca = useAsyncData<Politica | null>('faq-do-contato', async () => {
  const resultado = await obterPolitica(SLUG_DAS_PERGUNTAS)
  return resultado.ok ? resultado.valor : null
})

await Promise.all([busca, pronto])

const contato = computed(() => navegacao.value?.contato ?? null)
const politica = computed(() => busca.data.value)
const destaques = computed(() =>
  politica.value ? perguntas(politica.value).slice(0, PERGUNTAS_NA_PAGINA) : [],
)
const itensDoAcordeao = computed(() =>
  destaques.value.map((item, indice) => ({
    id: `p${indice + 1}`,
    pergunta: item.pergunta,
    resposta: item.resposta,
  })),
)
const textoFinal = computed(() =>
  politica.value ? textoDeContato(politica.value, contato.value) : null,
)

const origem = useOrigemDoSite()
const seo = computed(() => metadadosDoContato(destaques.value, origem))
useMetadados(() => seo.value.metadados)
</script>

<template>
  <div>
    <div class="ts-container ts-pagina ts-fale">
      <Migalhas :migalhas="seo.migalhas" />
      <header class="ts-fale__cabeca">
        <p class="ts-fale__sobre">Contato</p>
        <h1>Fale com a gente do jeito que preferir</h1>
        <p>Dúvida sobre medida, pedido, entrega ou garantia: escolha o canal.</p>
      </header>

      <div v-if="contato" class="ts-fale__canais">
        <section class="ts-canal ts-canal--principal" aria-labelledby="t-whatsapp">
          <h2 id="t-whatsapp">WhatsApp</h2>
          <p class="ts-canal__dado ts-num">{{ formatarNumeroDeWhatsapp(contato.whatsapp) }}</p>
          <p>{{ contato.atendimento }}</p>
          <a class="ts-btn ts-btn--whatsapp" :href="linkDoWhatsapp(contato.whatsapp)">
            <Icone nome="whatsapp" />Falar no WhatsApp
          </a>
        </section>
        <section class="ts-canal" aria-labelledby="t-telefone">
          <h2 id="t-telefone">Telefone</h2>
          <p class="ts-canal__dado ts-num">{{ formatarTelefone(contato.telefone) }}</p>
          <p>Atendimento no horário comercial.</p>
          <a class="ts-btn ts-btn--outline" :href="linkDeTelefone(contato.telefone)">
            <Icone nome="phone" />Ligar agora
          </a>
        </section>
        <section class="ts-canal" aria-labelledby="t-email">
          <h2 id="t-email">E-mail</h2>
          <p class="ts-canal__dado ts-canal__dado--email">{{ contato.email }}</p>
          <p>Para documentos e assuntos com mais detalhe.</p>
          <a class="ts-btn ts-btn--outline" :href="`mailto:${contato.email}`">
            <Icone nome="mail" />Escrever e-mail
          </a>
        </section>
      </div>

      <div class="ts-fale__grade">
        <section class="ts-fale__formulario" aria-labelledby="t-formulario">
          <h2 id="t-formulario">Escreva para a gente</h2>
          <FormularioContato :href-privacidade="rotas.politica('privacidade')" />
        </section>
        <aside class="ts-fale__atalhos" aria-labelledby="t-resolver">
          <h2 id="t-resolver">Resolva agora</h2>
          <ul>
            <li>
              <NuxtLink :to="rotas.meusPedidos()">
                <Icone nome="package" /><strong>Acompanhar pedido</strong
                ><span>Rastreio, nota fiscal e garantia</span>
              </NuxtLink>
            </li>
            <li>
              <NuxtLink :to="rotas.politica('trocas-e-devolucoes')">
                <Icone nome="truck" /><strong>Trocas e devoluções</strong
                ><span>Prazos e como pedir</span>
              </NuxtLink>
            </li>
            <li>
              <NuxtLink :to="rotas.politica('garantia')">
                <Icone nome="shield-check" /><strong>Garantia</strong
                ><span>O que cobre e como acionar</span>
              </NuxtLink>
            </li>
          </ul>
        </aside>
      </div>
    </div>

    <section v-if="lojas.length > 0" class="ts-secao ts-secao--cinza" aria-labelledby="t-lojas">
      <div class="ts-container">
        <h2 id="t-lojas" class="ts-secao__titulo">Fale direto com uma loja</h2>
        <ul class="ts-fale__lojas">
          <li v-for="loja in lojas" :key="loja.slug">
            <CartaoLoja :loja="loja" />
          </li>
        </ul>
        <p>
          <NuxtLink class="ts-link" :to="rotas.lojas()">Ver mapas e serviços das lojas</NuxtLink>
        </p>
      </div>
    </section>

    <section v-if="itensDoAcordeao.length > 0" id="faq" class="ts-secao" aria-labelledby="t-faq">
      <div class="ts-container ts-faq-grade">
        <div class="ts-faq-grade__lado">
          <h2 id="t-faq" class="ts-secao__titulo">Perguntas frequentes</h2>
          <p>
            <NuxtLink class="ts-link" :to="rotas.politica(SLUG_DAS_PERGUNTAS)">
              Ver todas as perguntas
            </NuxtLink>
          </p>
        </div>
        <Acordeao :itens="itensDoAcordeao" prefixo-id="faq" />
      </div>
    </section>
    <div v-if="textoFinal" class="ts-container ts-fale__fim">
      <BlocoContato :texto="textoFinal" :contato="contato" />
    </div>
  </div>
</template>
