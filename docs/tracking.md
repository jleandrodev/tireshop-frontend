# Plano de rastreamento

O que o site atual carrega, o que o site novo mede e o que falta fazer no contêiner do Google Tag
Manager. Decisões em [ADR 0016](adr/0016-medicao-com-consentimento.md).

## 1. Tags em produção (levantadas em 04/12/2026)

| Origem | Tag | Destino proposto |
|---|---|---|
| GTM `GTM-5ZZ95ZR` | Google Analytics 4 `G-4KJ4Y5LXRE` | Manter, ligada aos eventos da seção 3 |
| GTM | Google Ads `988357923` (conversão de compra) | Manter, no checkout |
| GTM | Meta Pixel `640722964397171` | Manter, ligado aos eventos novos e exigindo consentimento |
| GTM | Microsoft Clarity `u81j42iaid` (identificado pelo modelo da tag; confirmar) | Manter, mascarando a conta e os formulários |
| GTM e HTML | 10 tags do Universal Analytics `UA-27294233-1` | Remover: o serviço foi encerrado |
| HTML | Remarketing do Google Ads `1050722567` | Levar ao GTM, se a campanha ainda existir (D22) |
| HTML | Criteo `36612` | Levar ao GTM, se o contrato ainda existir (D22) |
| HTML | 40Nuggets | Remover |
| HTML | Trustvox `73315` | Tratado nas avaliações (D4) |

## 2. Consentimento

- O aviso pergunta **Aceitar** ou **Recusar**. A escolha fica em `localStorage`, chave `ts-cookies`
  (`{"v":2,"medicao":true}`), sem dado pessoal. O aceite antigo, do botão "Entendi", volta a perguntar.
- "Preferências de cookies", no rodapé do site e da loja, reabre a pergunta.
- Sem aceite, nada vai para o `dataLayer` e o Google Tag Manager não é contatado (modo básico).
- Consent Mode v2: `ad_storage`, `ad_user_data`, `ad_personalization` e `analytics_storage` começam
  negados; o aceite os concede, a recusa posterior os nega.
- O contêiner só carrega com `NUXT_PUBLIC_GTM_ID` preenchido. Visita que começa nas páginas da conta
  não o carrega até sair delas.

## 3. Eventos do `dataLayer`

Nomes e campos de comércio do GA4. Antes de um evento de comércio vai `{ ecommerce: null }`.

| Evento | Quando | Campos |
|---|---|---|
| `page_view` | Cada página vista | `page_path`, `page_location`, `page_title` |
| `view_item_list` | A lista de uma categoria aparece ou troca | `ecommerce.item_list_name`, `items` |
| `select_item` | Um produto da lista é tocado | `ecommerce.item_list_name`, `items` |
| `view_item` | Página de produto | `ecommerce` |
| `add_to_cart` | O pneu entra no carrinho, ou a quantidade sobe | `ecommerce` |
| `remove_from_cart` | O pneu sai, ou a quantidade desce | `ecommerce` |
| `view_cart` | O minicart é aberto, ou a página do carrinho | `ecommerce` |
| `begin_checkout` | "Finalizar compra" | `ecommerce` |
| `search` | Busca por medida | `search_term` |
| `view_promotion` | A primeira campanha da Home | `ecommerce.promotion_id`, `promotion_name` |
| `select_promotion` | Uma campanha é tocada | `ecommerce.promotion_id`, `promotion_name` |
| `generate_lead` | Contato, newsletter ou Avise-me aceitos | `formulario` |
| `login` | Entrada na conta | `method` |
| `sign_up` | Conta criada | `method` |
| `clique_whatsapp` | Link do WhatsApp | `destino` (número da loja, sem a mensagem) |
| `clique_telefone` | Link de telefone | `destino` |
| `clique_rede` | Link de rede social | `destino` |
| `view_article` | Artigo do blog | `artigo`, `categoria` |
| `avaliacao_enviada` | Avaliação de artigo enviada | `artigo`, `nota` |

Itens: `item_id`, `item_name`, `item_brand`, `price` (à vista, em reais), `quantity`.

**Nunca** vão: nome, e-mail, telefone ou CEP de quem visita, CPF, número de pedido, texto de
mensagem ou de busca livre. Dos endereços passam só os parâmetros de campanha e de listagem.

## 4. Compra (`purchase`): contrato para o checkout

O checkout é de outro sistema, então o `purchase` é responsabilidade dele. Para a conversão do GA4,
do Google Ads e do Meta continuar valendo, a página de confirmação precisa:

1. usar o mesmo contêiner e respeitar a escolha feita na loja (mesmo domínio, ou o consentimento
   repassado; D21);
2. empurrar uma vez por pedido:

```js
dataLayer.push({ ecommerce: null })
dataLayer.push({
  event: 'purchase',
  ecommerce: {
    transaction_id: 'TS-100377',
    currency: 'BRL',
    value: 2119.6,
    shipping: 0,
    items: [{ item_id: '3084', item_name: 'Pneu …', price: 529.9, quantity: 4 }],
  },
})
```

3. manter o domínio do checkout na lista de domínios do GA4 (medição entre domínios).

## 5. Checklist de quem administra o GTM

- [ ] Criar um ambiente ou um contêiner de teste: publicar no atual muda o site que está no ar.
- [ ] Gatilhos de evento personalizado para os nomes da seção 3, e as tags GA4 de cada um.
- [ ] Desligar as medições automáticas do GA4 que duplicam `page_view` (histórico do navegador).
- [ ] Exigir consentimento nas tags do Meta, do Clarity e, se ficarem, do Criteo e do remarketing.
- [ ] Meta: ligar `ViewContent`, `AddToCart`, `InitiateCheckout`, `Lead` e `Purchase` aos eventos.
- [ ] Clarity: mascarar a área da conta e todos os campos de formulário.
- [ ] Remover as tags do Universal Analytics e do 40Nuggets.
- [ ] Antes da virada, conferir no GTM Preview e no GA4 DebugView, com o id preenchido num ambiente
      de teste. O CI não cobre isso: roda sem o id.
