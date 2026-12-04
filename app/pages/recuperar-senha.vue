<script setup lang="ts">
import '~/assets/css/formularios.css'
import '~/assets/css/conta.css'
import { rotas } from '~~/layers/shared'

// T-1439 · REQ-14-09: pedido de nova senha.
useCabecaPrivada('Recuperar senha', rotas.recuperarSenha())
</script>

<template>
  <div class="ts-container ts-pagina">
    <Migalhas
      :migalhas="[
        { rotulo: 'Entrar', href: rotas.entrar() },
        { rotulo: 'Recuperar senha', href: null },
      ]"
    />
    <section class="ts-acesso__cartao ts-acesso__cartao--sozinho">
      <p class="ts-conta__sobre">Minha conta</p>
      <h1>Recuperar senha</h1>
      <p class="ts-conta__descricao">
        Informe o e-mail da conta. Se ele estiver cadastrado, você recebe as instruções para criar
        uma senha nova.
      </p>
      <FormularioRecuperarSenha />
      <NuxtLink class="ts-link ts-form__link" :to="rotas.entrar()">Voltar para o login</NuxtLink>
    </section>
  </div>
</template>
