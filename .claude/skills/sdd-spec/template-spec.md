# Spec NN — <nome do módulo>

| | |
|---|---|
| PRD | [prd.md](prd.md), aprovado em AAAA-MM-DD |
| Contexto do domínio | [<contexto>](../../docs/domain/<contexto>.md) |
| ADRs que se aplicam | 000x, 000y |
| Depende de | Módulos NN, NN |

## 1. Objetivo

<Uma ou duas frases: o que o usuário passa a conseguir fazer quando o módulo termina.>

## 2. Requisitos

| Id | Requisito | RF do PRD |
|---|---|---|
| REQ-NN-01 | <frase técnica, afirmativa, testável> | RF001 |

## 3. Critérios de aceite

**CA-NN-01 · <título>** (CA001)
- **Dado** <estado inicial>
- **Quando** <ação>
- **Então** <resultado observável>

## 4. Rastreabilidade

Todo RF e todo CA do PRD aparece aqui, com o teste que o prova.

| PRD | Spec | Tasks | Teste que prova |
|---|---|---|---|
| RF001 · CA001 | REQ-NN-01 · CA-NN-01 | T-NN01, T-NN05 | `caminho/do/teste.spec.ts` |

## 5. Desenho técnico

<Contexto dono, o que se reaproveita (com caminho), o que é novo, por camada. Só o necessário para
quem vai implementar não ter de decidir arquitetura.>

## 6. Contratos

| Endpoint | Schema | Mudança | Usado para |
|---|---|---|---|
| `GET /…` | `<Schema>` | nenhuma · aditiva · quebra | <bloco da tela> |

## 7. Estados de tela

| Bloco | Carregando | Sucesso | Vazio | Erro |
|---|---|---|---|---|
| <bloco> | <esqueleto> | <o normal> | <mensagem e ação> | <mensagem e "Tentar de novo"> |

## 8. Regras de marca, acessibilidade e SEO

- <só o que é deste módulo>

## 9. Fora do escopo

- <o que parece deste módulo e não é>
