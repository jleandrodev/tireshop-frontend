<script setup lang="ts">
import { computed } from 'vue'
import '~/assets/css/formularios.css'
import '~/assets/css/conta.css'
import { rotas } from '~~/layers/shared'
import { useConta, type EnderecoDaConta, type ErroDaConta } from '~~/layers/conta'

// T-1442 · REQ-14-12 (P14): os endereços salvos.
definePageMeta({ middleware: 'conta' })
useCabecaPrivada('Endereços', rotas.meusEnderecos())

const router = useRouter()
const { listarEnderecos } = useConta()

const busca = useAsyncData<{ enderecos: readonly EnderecoDaConta[]; erro: ErroDaConta | null }>(
  'conta:enderecos',
  async () => {
    const resultado = await listarEnderecos()
    return resultado.ok
      ? { enderecos: resultado.valor, erro: null }
      : { enderecos: [], erro: resultado.erro }
  },
)
await busca
const enderecos = computed(() => busca.data.value?.enderecos ?? [])
const erro = computed(() => busca.data.value?.erro ?? null)
useSessaoExpirada(() => erro.value)

function aoMudar(lista: readonly EnderecoDaConta[]): void {
  busca.data.value = { enderecos: lista, erro: null }
}
</script>

<template>
  <div class="ts-container ts-pagina">
    <Migalhas
      :migalhas="[
        { rotulo: 'Minha conta', href: rotas.minhaConta() },
        { rotulo: 'Endereços', href: null },
      ]"
    />
    <CascaDaConta
      titulo="Endereços"
      descricao="Salve onde você quer receber os pneus."
      @saiu="router.push(rotas.entrar())"
    >
      <Esqueleto v-if="busca.status.value === 'pending'" largura="100%" :altura="320" />
      <EstadoDeErro v-else-if="erro" :erro="erro" @tentar="busca.refresh()" />
      <ListaDeEnderecos v-else :enderecos="enderecos" @mudou="aoMudar" />
    </CascaDaConta>
  </div>
</template>
