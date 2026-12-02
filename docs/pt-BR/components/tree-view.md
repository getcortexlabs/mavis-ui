---
title: TreeView
---

# TreeView

::: info Adicionado na alpha.11
Incluído no Mavis 0.1.0-alpha.11 para Vue + Vite, Nuxt e NativeScript iOS/Android. Mantenha core e renderizadores na mesma versão.
:::

<ComponentPreview component="tree-view" :height="850" />

```vue
<MTreeView
  v-model="selected"
  v-model:expanded="expanded"
  :nodes="nodes"
  label="Files"
  @load="loadChildren"
/>
```

| Prop                          | Type                     | Default            | Descrição                                                 |
| ----------------------------- | ------------------------ | ------------------ | --------------------------------------------------------- |
| `nodes`                       | `readonly TreeNode[]`    | `required`         | key, label, disabled, children e hasChildren.             |
| `modelValue / v-model`        | `ChoiceValue or null`    | `null`             | Chave selecionada, independente da expansão.              |
| `expanded / v-model:expanded` | `readonly ChoiceValue[]` | `[]`               | Chaves dos ramos abertos.                                 |
| `loadingKeys`                 | `readonly ChoiceValue[]` | `[]`               | Ramos carregando; evita repetir pedidos durante a espera. |
| `disabled / emptyLabel`       | `boolean / string`       | `false / No items` | Indisponibilidade global e estado vazio.                  |

Cada nó tem uma chave única em toda a árvore; ciclos e profundidade acima de 100 níveis são rejeitados. hasChildren com children ausente emite load ao expandir. O app busca os filhos, atualiza nodes e controla loadingKeys; forneça [] para um resultado vazio. Requisições, erros e cancelamento pertencem ao app. Web oferece roving tabindex, setas, Home/End, busca por inicial e Enter/Space; setas de expansão seguem o padrão de árvore esquerda/direita. Nativo mantém ações explícitas para expandir e selecionar. MReveal/Jolt anima a expansão com movimento reduzido. Não há seleção em cascata nem virtualização nesta versão.

Ao abrir um ramo, a altura cresce enquanto a seta gira com uma mola leve. Filhos que aparecem porque um ramo abriu ou terminou de carregar chegam um após o outro, com poucos milissegundos de diferença; ramos já abertos na primeira renderização ficam parados. Um filho que recebe o foco do teclado durante a chegada se acomoda na hora, então o contorno de foco nunca se desloca. O nó selecionado mostra um check que surge com um pequeno salto e encolhe quando a seleção muda; o espaço dele fica sempre reservado. Com movimento reduzido, os filhos aparecem no lugar.

<<< @/../examples/catalog/shared/demos/TreeViewDemo.vue

## Desktop

Cada linha é um botão nativo: as setas para cima e para baixo percorrem as linhas visíveis, a seta para a direita abre um ramo ou entra nele, a da esquerda fecha o ramo ou volta ao pai, Enter ou Espaço seleciona, e uma letra pula para o próximo rótulo que começa com ela. A seta ao lado do rótulo abre o ramo com o mouse e fica fora da ordem do Tab; os filhos carregam pelo evento `load`, como nos outros renderizadores. Veja [Componentes de desktop](../guide/desktop-components#mtreeview).
