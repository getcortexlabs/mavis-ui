---
title: TransferList
---

# TransferList

::: info Incluído na RC.12
Disponível no Mavis 0.1.0-rc.12 para Vue + Vite, Nuxt e NativeScript. Mantenha os pacotes Mavis na mesma versão.
:::

<ComponentPreview component="transfer-list" :height="1100" />

```vue
<MTransferList v-model="selectedIds" :options="options" label="Expedition kit" />
```

| Prop                                                                                 | Type                    | Default      | Contrato                                                  |
| ------------------------------------------------------------------------------------ | ----------------------- | ------------ | --------------------------------------------------------- |
| `options`                                                                            | readonly ChoiceOption[] | required     | Value único, label e disabled opcional.                   |
| `modelValue`                                                                         | readonly ChoiceValue[]  | []           | Identidades selecionadas; a aplicação aceita as mudanças. |
| `animated / disabled`                                                                | boolean                 | true / false | Layout de lista com Jolt e disponibilidade.               |
| `availableLabel / selectedLabel / searchLabel / addLabel / removeLabel / emptyLabel` | string                  | English      | Nomes dos painéis, filtros e ações de transferência.      |

Checkboxes usam Tab/Espaço; ações têm botões explícitos e não exigem arraste. Filtrar preserva marcações: a ação transfere todos os itens marcados e habilitados daquele lado, inclusive os ocultos pelo filtro. Itens desabilitados não se movem. Ids selecionados desconhecidos são preservados para catálogos assíncronos da aplicação. Abaixo de 620px/DIP, os painéis se empilham.

Quando opções mudam de lado, a lista de origem fecha o espaço e elas chegam à outra lista uma após a outra, enquanto a contagem daquela lista dá um leve pulo. Opções que já estão na tela e os botões de ação nunca se movem sob o ponteiro. O Jolt não copia um checkbox, então a opção movida não deixa uma cópia desaparecendo. `:animated="false"` e o movimento reduzido mantêm cada mudança, sem o movimento.

<<< @/../examples/catalog/shared/demos/TransferListDemo.vue

Na Web, no iOS e no Android, uma opção transferida pode percorrer a distância entre as duas listas. Alterar o valor controlado usa a mesma transição dos botões de transferência. Use `:animated="false"` para mover a opção imediatamente.

## Desktop

As listas ficam lado a lado quando há espaço e uma sobre a outra quando a janela estreita. Nos dois layouts, a opção transferida percorre a distância da posição anterior até o destino. Use `animated` desativado para mover na hora. Veja [Componentes de desktop](../guide/desktop-components#mtransferlist).
