---
title: SearchBar
---

# SearchBar

Prévia para Vue Web e NativeScript em iOS e Android.

<ComponentPreview component="search-bar" :height="660" />

```vue
<MSearchBar
  v-model="query"
  label="Buscar uma foto"
  clearLabel="Limpar busca"
  cancelLabel="Cancelar"
  showCancel
  @submit="search"
  @cancel="leaveSearch"
/>
```

A digitação atualiza a consulta controlada. Enter ou a tecla Buscar do celular emite `submit(query)`. Limpar pede um valor vazio e devolve o foco ao campo. Cancelar tira o foco e emite `cancel`, deixando a navegação e a consulta salva com a aplicação. Use `clearLabel` e `cancelLabel` para traduzir as ações.

| Propriedade                | Tipo      | Padrão                  | Descrição                                                                                     |
| -------------------------- | --------- | ----------------------- | --------------------------------------------------------------------------------------------- |
| `modelValue / v-model`     | `string`  | `''`                    | Consulta controlada.                                                                          |
| `label`                    | `string`  | obrigatório             | Rótulo visível e nome do campo.                                                               |
| `showCancel`               | `boolean` | `false`                 | Mostra a ação Cancelar.                                                                       |
| `searching`                | `boolean` | `false`                 | O app informa uma busca em andamento: o ícone de busca pulsa e a barra Web marca `aria-busy`. |
| `clearLabel / cancelLabel` | `string`  | `Clear search / Cancel` | Nomes localizáveis das ações.                                                                 |

## Movimento

O ícone de busca dá uma olhadinha rápida enquanto o texto muda e, com `searching` ligado, pulsa com calma até o app desligá-lo. O botão Limpar aparece com o primeiro caractere e encolhe quando o campo fica vazio; Cancelar entra quando `showCancel` é ligado e sai do mesmo jeito. Enquanto saem, nenhum dos dois age. O campo em si não se move nem muda de tamanho: foco, cursor e texto digitado ficam no lugar, por isso ele não cresce ao receber o foco. Com movimento reduzido, a pulsação assenta em vez de se repetir.

<<< @/../examples/catalog/shared/demos/SearchBarDemo.vue

Na Web e no NativeScript, `searching` mantém o ícone pulsando em uma única animação. Ao desativá-lo, o ícone volta ao repouso e o campo preserva o cursor e o texto.

## Desktop

No desktop, Return envia a busca e Escape limpa o campo quando há texto, como nos campos de busca do sistema. Enquanto `searching` estiver ativo, o indicador de progresso do sistema aparece no lugar do ícone de busca; veja [Componentes de desktop](../guide/desktop-components#msearchbar).
