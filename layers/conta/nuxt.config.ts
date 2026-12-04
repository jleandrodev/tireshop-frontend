// Layer "conta" (T-1439, ADR 0002): a área logada do cliente. Registra ui/ como pasta de
// componentes, como as demais.
export default defineNuxtConfig({
  components: [{ path: './ui', pathPrefix: false }],
})
