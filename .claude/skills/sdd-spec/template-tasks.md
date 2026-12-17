# Tasks NN — <nome do módulo>

Spec: [spec.md](spec.md). Execução: skill `sdd-dev-task`.

Ordem: de cima para baixo. Uma task por vez. Todo comando roda no contêiner: `pnpm x` é `bin/pnpm x`.

---

### [ ] T-NN01 · <comportamento, em uma frase>

- **Requisito:** REQ-NN-01
- **Camada:** domínio
- **Teste primeiro:** `layers/<ctx>/domain/<arquivo>.spec.ts`
  - <caso com entrada e resultado: "recusa aro vazio">
  - <caso de borda ou de erro>
- **Pronto quando:** <critério objetivo, além de o teste passar>
- **Arquivos:** `layers/<ctx>/domain/<arquivo>.ts`, `layers/<ctx>/domain/<arquivo>.spec.ts`
- **Fora do escopo:** <o que parece caber e não cabe>

### [ ] T-NN02 · <comportamento, em uma frase>

- **Requisito:** REQ-NN-01
- **Camada:** aplicação
- **Teste primeiro:** `layers/<ctx>/application/<arquivo>.spec.ts`
  - <caso>
- **Pronto quando:** <critério objetivo>
- **Arquivos:** `layers/<ctx>/application/<arquivo>.ts`
- **Depende de:** T-NN01

---

## Pendências

<!-- Vazio ao criar. Cada item que surgir começa com [task T-xxxx], [cliente Dn] ou [encerrada: motivo]. -->
