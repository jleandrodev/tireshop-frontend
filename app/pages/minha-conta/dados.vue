<script setup lang="ts">
import { computed } from 'vue'
import '~/assets/css/formularios.css'
import '~/assets/css/conta.css'
import { rotas } from '~~/layers/shared'
import { useConta, useSessao, type ErroDaConta, type Perfil } from '~~/layers/conta'

// T-1442 · REQ-14-12 (P14): dados pessoais, senha e privacidade.
definePageMeta({ middleware: 'conta' })
useCabecaPrivada('Meus dados', rotas.meusDados())

const router = useRouter()
const { obterPerfil } = useConta()
const { carregar } = useSessao()

const busca = useAsyncData<{ perfil: Perfil | null; erro: ErroDaConta | null }>(
  'conta:perfil',
  async () => {
    const resultado = await obterPerfil()
    return resultado.ok
      ? { perfil: resultado.valor, erro: null }
      : { perfil: null, erro: resultado.erro }
  },
)
await busca
const perfil = computed(() => busca.data.value?.perfil ?? null)
const erro = computed(() => busca.data.value?.erro ?? null)
useSessaoExpirada(() => erro.value)

async function aoSalvar(novo: Perfil): Promise<void> {
  busca.data.value = { perfil: novo, erro: null }
  // O nome do cabeçalho vem da sessão.
  await carregar()
}
</script>

<template>
  <div class="ts-container ts-pagina">
    <Migalhas
      :migalhas="[
        { rotulo: 'Minha conta', href: rotas.minhaConta() },
        { rotulo: 'Meus dados', href: null },
      ]"
    />
    <CascaDaConta titulo="Meus dados" @saiu="router.push(rotas.entrar())">
      <Esqueleto v-if="busca.status.value === 'pending'" largura="100%" :altura="320" />
      <EstadoDeErro v-else-if="erro" :erro="erro" @tentar="busca.refresh()" />
      <template v-else-if="perfil">
        <section class="ts-conta__bloco" aria-labelledby="t-pessoais">
          <h2 id="t-pessoais">Dados pessoais</h2>
          <FormularioPerfil :perfil="perfil" @salvo="aoSalvar" />
        </section>
        <section class="ts-conta__bloco" aria-labelledby="t-senha">
          <h2 id="t-senha">Senha</h2>
          <FormularioSenha />
        </section>
        <p class="ts-form__nota">
          Como a TireShop trata seus dados:
          <a class="ts-link" :href="rotas.politica('privacidade')">Política de Privacidade</a>.
        </p>
      </template>
    </CascaDaConta>
  </div>
</template>
