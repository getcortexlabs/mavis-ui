---
title: DataTable
---

# DataTable

::: info Adicionado na alpha.11
Incluído no Mavis 0.1.0-alpha.11 para Vue + Vite, Nuxt e NativeScript iOS/Android. Mantenha core e renderizadores na mesma versão.
:::

<ComponentPreview component="data-table" :height="850" />

```vue
<MDataTable
  :items="rows"
  :columns="columns"
  v-model:sort="sort"
  v-model:selected="selected"
  label="Collections"
  selectable
/>
```

| Prop                                  | Type                                     | Default         | Descrição                                                                                    |
| ------------------------------------- | ---------------------------------------- | --------------- | -------------------------------------------------------------------------------------------- |
| `items / itemKey`                     | `readonly object[] / string or function` | `required / id` | Dados da página e identidade estável.                                                        |
| `columns`                             | `readonly DataColumn[]`                  | `required`      | Chave, título, largura, alinhamento e acesso ao valor.                                       |
| `sort / v-model:sort`                 | `DataSort or null`                       | `null`          | Emite ascendente, descendente e sem ordem; o app ordena os dados.                            |
| `selected / v-model:selected`         | `readonly ChoiceValue[]`                 | `[]`            | Chaves selecionadas; preserva seleção fora da página atual.                                  |
| `selectable / rowDisabled / rowLabel` | `boolean / function / function`          | `false / — / —` | Seleção opcional, indisponibilidade por linha e rótulo acessível.                            |
| `disabled / loading`                  | `boolean`                                | `false`         | Bloqueiam edição; loading apresenta indicador.                                               |
| `selectionLabel`                      | `(count) => string`                      | `—`             | Texto com a quantidade de linhas selecionadas, ao lado do título de uma tabela selecionável. |

A tabela recebe os dados da página atual. Ordenação, filtros, requisições e paginação pertencem ao app; use MPagination no slot footer. Os slots cell e cell:chave recebem item, itemKey, column, value e index; actions e empty também estão disponíveis. Web usa tabela HTML com cabeçalhos e aria-sort; no nativo, as colunas têm rolagem horizontal e cada célula mantém o título da coluna. Chaves numéricas e strings são distintas. Não é uma grade editável nem uma lista virtualizada: pagine conjuntos grandes.

As linhas mantêm a identidade, então uma nova ordenação leva cada linha ao seu lugar em vez de redesenhar a tabela. A seta de ordenação gira com uma mola quando a direção muda e surge com um pequeno salto na coluna que acabou de virar a chave; `aria-sort` e o nome do botão mudam na hora. Na Web, o fundo da linha selecionada aparece aos poucos, e a contagem de `selectionLabel` dá um leve pulo a cada mudança. A contagem é texto comum, não uma região viva: os checkboxes já informam cada mudança. Com movimento reduzido, todos os estados continuam e o movimento sai.

<<< @/../examples/catalog/shared/demos/DataTableDemo.vue

## Desktop

No Mac e no Windows, o cabeçalho fica acima das linhas, que rolam quando a tabela recebe menos altura do que precisa; uma coluna ordenável é um botão nativo, e arrastar a borda de uma coluna muda a largura dela durante a sessão. Numa tabela selecionável, as caixas de seleção das linhas aceitam as setas, Home e End para ir de uma linha a outra, e Espaço ou Enter para selecionar. Todas as linhas ficam montadas (não há janela virtual), e a largura definida no arraste não é informada ao app. Veja [Componentes de desktop](../guide/desktop-components#mdatatable).
