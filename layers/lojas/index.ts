// API pública do contexto "lojas" (ADR 0002): o único caminho de import permitido de fora desta
// layer (tests/infra/arquitetura.spec.ts reprova import de caminho interno). Usada pela Home (seção
// de lojas, módulo 09), pelo mega menu "Lojas Físicas" (módulo 02) e pelo Sobre nós (módulo 11).
export * from './domain/erros'
export * from './domain/endereco'
export * from './domain/horario'
export * from './domain/contato'
export * from './domain/grupo-de-marcas'
export * from './domain/banner-loja'
export * from './domain/textos-da-loja'
export * from './domain/loja'
export * from './domain/loja-resumo'
export * from './domain/hub-de-lojas'
export * from './domain/portas'
export * from './domain/__fabricas__/loja'
export * from './application/listar-lojas'
export * from './application/obter-loja'
export * from './application/metadados-da-loja'
export * from './application/metadados-do-hub'
export * from './application/__falsos__/loja-repository-falso'
export * from './adapters/http/loja-resumo.schema'
export * from './adapters/http/hub-de-lojas.schema'
export * from './adapters/http/hub-de-lojas.mapper'
export * from './adapters/http/loja.schema'
export * from './adapters/http/loja.mapper'
export * from './adapters/http/http-loja-repository'
export * from './ui/composables/use-lojas'
export * from './ui/composables/use-lojas-da-home'
export * from './ui/composables/use-lojas-do-site'
export * from './ui/composables/use-loja-da-rota'
// T-1213: os cartões também são auto-importados pelo Nuxt (nuxt.config.ts desta layer); o export
// nomeado serve a quem prefere o import explícito (a seção de lojas da Home, módulo 09). Atenção:
// por causa deles, este arquivo só carrega onde há o plugin do Vue (Nuxt, projeto "nuxt" do
// Vitest) — teste do projeto "unidade" importa daqui só com `import type`.
export { default as CartaoLoja } from './ui/components/CartaoLoja.vue'
export { default as CartaoLojaHub } from './ui/components/CartaoLojaHub.vue'
export { default as LojasDaHome } from './ui/components/LojasDaHome.vue'
