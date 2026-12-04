<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { linkDeTelefone, useConsentimento } from '#layers/shared'
import { linksVisiveis } from '../../domain/navegacao'
import { useNavegacao } from '../composables/use-navegacao'

// T-0205/T-0210 · REQ-02-10, REQ-02-11: colunas, redes, selos, pagamentos e os dados fiscais. Os
// destinos dos selos são os do site no ar (protótipo). O lugar "newsletter" nasce aqui; o
// formulário é da T-0218.
const { navegacao } = useNavegacao()
// T-1707 · REQ-17-01: quem já escolheu pode mudar de ideia.
const { reabrir } = useConsentimento()

// T-1434: a nota da loja no selo "Loja confiável" chega por prop (o layout a pede ao contexto
// Avaliações); sem ela, o selo fica sem o número.
defineProps<{ nota?: string }>()

// "Abertas a partir de 900px, fechadas abaixo, também ao redimensionar" (REQ-02-10): o padrão
// (antes do primeiro `onMounted`) é aberto — a coluna funciona sem JavaScript, igual ao protótipo.
const LARGURA_MINIMA_ABERTA = 900
const colunaAberta = ref(true)

function sincronizarLargura(): void {
  colunaAberta.value = window.innerWidth >= LARGURA_MINIMA_ABERTA
}

onMounted(() => {
  sincronizarLargura()
  window.addEventListener('resize', sincronizarLargura)
})
onUnmounted(() => window.removeEventListener('resize', sincronizarLargura))

// `useState`: calculado uma vez no servidor e reaproveitado no cliente (sem isso, o ano
// recalculado na hidratação podia divergir do que o SSR já mandou, por volta da virada do ano).
const ano = useState('ano-do-rodape', () => new Date().getFullYear())
</script>

<template>
  <footer v-if="navegacao" class="ts-rodape ts-on-ink">
    <div class="ts-container">
      <div class="ts-rodape__grade">
        <div class="ts-rodape__marca">
          <img
            src="/img/logo-tireshop-sobre-preto.svg"
            width="147"
            height="40"
            loading="lazy"
            alt="TireShop"
          />
          <p>
            Pneus novos com nota fiscal e garantia de fábrica, desde 2001. Cinco lojas físicas e
            entrega para todo o Brasil.
          </p>
          <ul class="ts-redes" aria-label="Redes sociais">
            <li v-for="rede in navegacao.redes" :key="rede.id">
              <a :href="rede.href" :aria-label="`TireShop no ${rede.nome}`">
                <Icone :nome="rede.id" />
              </a>
            </li>
          </ul>
        </div>
        <details
          v-for="coluna in navegacao.rodape.colunas"
          :key="coluna.titulo"
          class="ts-rodape__coluna"
          :open="colunaAberta"
        >
          <summary>
            <span class="ts-rodape__titulo">{{ coluna.titulo }}</span>
          </summary>
          <ul class="ts-rodape__lista">
            <li v-for="link in linksVisiveis(coluna.links)" :key="link.rotulo">
              <a :href="link.href">{{ link.rotulo }}</a>
            </li>
          </ul>
        </details>
      </div>

      <slot name="newsletter" />

      <div class="ts-rodape__selos">
        <ul class="ts-selos-loja" aria-label="Selos de confiança">
          <li>
            <a class="ts-selo-loja" href="https://certificados.trustvox.com.br/tireshop">
              <span class="ts-estrelas" aria-hidden="true">
                <Icone v-for="estrela in 5" :key="estrela" nome="star-cheia" />
              </span>
              <span class="ts-selo-loja__texto"
                ><strong>Loja confiável</strong
                ><template v-if="nota">{{ nota }} de 5 na Trustvox</template></span
              >
            </a>
          </li>
          <li>
            <a
              class="ts-selo-loja ts-selo-loja--img"
              href="https://transparencyreport.google.com/safe-browsing/search?url=tireshop.com.br&amp;hl=pt_BR"
            >
              <img
                src="/img/selos/site-seguro-google.webp"
                width="325"
                height="125"
                loading="lazy"
                alt="Site Seguro Google"
              />
            </a>
          </li>
          <li>
            <span class="ts-selo-loja">
              <Icone class="ts-selo-loja__icone" nome="shield-check" />
              <span class="ts-selo-loja__texto"><strong>Certificado SSL</strong>Comodo Secure</span>
            </span>
          </li>
        </ul>
        <ul class="ts-pagamentos" aria-label="Formas de pagamento">
          <li class="ts-pagamento ts-pagamento--texto">
            <img src="/img/pagamentos/pix.svg" width="16" height="16" loading="lazy" alt="" />
            Pix
          </li>
          <li class="ts-pagamento ts-pagamento--texto">
            <Icone nome="barcode" />
            Boleto
          </li>
          <li class="ts-pagamento">
            <img src="/img/pagamentos/visa.svg" width="40" height="24" loading="lazy" alt="Visa" />
          </li>
          <li class="ts-pagamento">
            <img
              src="/img/pagamentos/mastercard.svg"
              width="40"
              height="24"
              loading="lazy"
              alt="Mastercard"
            />
          </li>
          <li class="ts-pagamento">
            <img
              src="/img/pagamentos/amex.svg"
              width="40"
              height="24"
              loading="lazy"
              alt="American Express"
            />
          </li>
          <li class="ts-pagamento">
            <img src="/img/pagamentos/elo.svg" width="40" height="24" loading="lazy" alt="Elo" />
          </li>
          <li class="ts-pagamento">
            <img
              src="/img/pagamentos/diners.svg"
              width="40"
              height="24"
              loading="lazy"
              alt="Diners Club"
            />
          </li>
        </ul>
      </div>

      <div class="ts-rodape__base">
        <p class="ts-rodape__fiscal">{{ navegacao.rodape.textoFiscal }}</p>
        <p class="ts-rodape__empresa">
          {{ navegacao.contato.razaoSocial }} · CNPJ: {{ navegacao.contato.cnpj }} · Fone:
          <a :href="linkDeTelefone(navegacao.contato.telefone)">{{ navegacao.contato.telefone }}</a>
          · E-mail:
          <a :href="`mailto:${navegacao.contato.email}`">{{ navegacao.contato.email }}</a> ·
          Atendimento: {{ navegacao.contato.atendimento }}.
        </p>
        <button type="button" class="ts-rodape__cookies" @click="reabrir">
          Preferências de cookies
        </button>
        <p class="ts-rodape__direitos">Todos os direitos reservados {{ ano }}</p>
      </div>
    </div>
  </footer>
  <footer v-else class="ts-rodape" />
  <!-- T-0211: montado aqui (não em app/layouts/default.vue) para não abrir uma terceira busca a
       /navegacao — ver Decisões da task. -->
  <BotaoWhatsapp :numero="navegacao?.contato.whatsapp ?? null" />
</template>
