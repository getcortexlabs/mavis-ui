---
title: MultiSelect
description: Várias escolhas. Um só lugar.
---

# MultiSelect

Várias escolhas. Um só lugar.

::: info Adicionado na alpha.7
Disponível na Mavis `0.1.0-alpha.7`.
:::

<ComponentPreview component="multi-select" />

```vue
<m-multi-select v-model="extras" :options="options" label="Extras" :maxSelected="2" />
```

Busca local em uma Sheet nos dois renderizadores. Cada seleção deve existir em options; filtro não apaga seleções. Não inclui paginação remota ou virtualização. O app atualiza opções e seleção de forma consistente.

| Propriedade                              | Tipo                      | Padrão                           | Descrição                                            |
| ---------------------------------------- | ------------------------- | -------------------------------- | ---------------------------------------------------- |
| `modelValue / v-model`                   | `readonly ChoiceValue[]`  | `[]`                             | Valores únicos controlados pelo app.                 |
| `options`                                | `readonly ChoiceOption[]` | `required`                       | Opções locais com valor, rótulo e disabled opcional. |
| `label`                                  | `string`                  | `required`                       | Rótulo e título da Sheet.                            |
| `maxSelected`                            | `number`                  | `—`                              | Limite positivo de escolhas.                         |
| `searchLabel / closeLabel / removeLabel` | `string`                  | `Search options / Done / Remove` | Textos das ações, definidos pelo app.                |

Um valor recém-escolhido surge como chip com um pequeno salto, no lugar onde entra. A remoção continua imediata no seu modelo: o chip sai da árvore na hora enquanto uma cópia estática encolhe e desaparece e os vizinhos fecham o espaço, inclusive no último chip. Valores presentes na primeira renderização não se animam, e o movimento reduzido dispensa a chegada e a saída.

<<< @/../examples/catalog/shared/demos/MultiSelectDemo.vue

A ajuda abaixo da seleção dá lugar ao erro enquanto a altura se ajusta. O leitor de tela recebe a descrição atual assim que o erro muda.

## Desktop

No desktop, as opções abrem numa lista abaixo do campo com uma busca no topo, e as setas e o Return dessa busca agem sobre a lista. Os valores escolhidos ficam como chips abaixo do campo, cada um com seu botão de remover; veja [Componentes de desktop](../guide/desktop-components#mmultiselect).
