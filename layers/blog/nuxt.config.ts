// Layer "blog" (T-1602, ADR 0002). Registra ui/ como pasta de componentes, como as outras.
export default defineNuxtConfig({
  components: [{ path: './ui', pathPrefix: false }],
})
