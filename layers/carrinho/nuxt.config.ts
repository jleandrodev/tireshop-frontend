// Layer "carrinho" (T-0004, ADR 0002). Registra ui/ como pasta de componentes (T-0007): o Nuxt só
// auto-importa de components/ por padrão; um nome de pasta próprio precisa de registro explícito.
// T-0607: o Pinia entra por esta layer — o carrinho é o primeiro estado de cliente que atravessa
// páginas (ADR 0007); a comparação (módulo 08) reaproveita o mesmo módulo.
export default defineNuxtConfig({
  modules: ['@pinia/nuxt'],
  components: [{ path: './ui', pathPrefix: false }],
})
