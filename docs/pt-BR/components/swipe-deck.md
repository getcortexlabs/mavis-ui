---
title: SwipeDeck
---

# SwipeDeck

::: info Incluído na RC.12
Disponível no Mavis 0.1.0-rc.12 para Vue + Vite, Nuxt e NativeScript. Mantenha os pacotes Mavis na mesma versão.
:::

<ComponentPreview component="swipe-deck" :height="1100" />

```vue
<MSwipeDeck
  v-model="currentId"
  :items="cards"
  label="Discover"
  :canUndo="history.length > 0"
  @decide="history.push($event)"
  @undo="undo"
/>
```

| Prop                                                 | Type                     | Default      | Contrato                                                           |
| ---------------------------------------------------- | ------------------------ | ------------ | ------------------------------------------------------------------ |
| `items`                                              | readonly SwipeCard[]     | required     | Id único, título e descrição/imagem opcionais.                     |
| `modelValue`                                         | string \| number \| null | null         | Identidade do card atual. null ou id ausente exibe o estado vazio. |
| `threshold / height`                                 | number                   | 90 / 340     | Distância para decidir e altura do card em px/DIP.                 |
| `animated / disabled`                                | boolean                  | true / false | Movimento de saída/retorno e disponibilidade.                      |
| `canUndo`                                            | boolean                  | false        | Habilita desfazer; o histórico pertence à aplicação.               |
| `acceptLabel / rejectLabel / undoLabel / emptyLabel` | string                   | English      | Ações e estado vazio traduzíveis.                                  |

Jolt controla arraste, retorno com mola e saída rotacionada. Botões oferecem as mesmas decisões sem gesto. decide({item, decision}) emite accept/reject; update:modelValue propõe o próximo item. Desfazer só emite undo; restaure o id anterior na aplicação. Atualizações rejeitadas acomodam o mesmo card. O slot item recebe {item, index}; mantenha ações fora da superfície de arraste.

Com `animated`, o card se inclina para o lado em que é arrastado e um carimbo com o rótulo de aceitar ou recusar aparece conforme se aproxima do limite, enquanto os cards de trás sobem em direção à frente. Depois de uma decisão, o próximo card sobe para o lugar. Quando a aplicação restaura o card anterior após `undo`, ele volta pelo lado por onde saiu. No NativeScript, as decisões têm um toque háptico. `animated: false` mantém o card reto e remove os carimbos.

<<< @/../examples/catalog/shared/demos/SwipeDeckDemo.vue

## Desktop

No desktop, o cartão é arrastado para o lado com o ponteiro e decidido quando passa de `threshold`; um clique secundário nele oferece as mesmas escolhas dos botões num menu. O cartão sai deslizando e sumindo, sem girar, e não há resposta tátil. Veja [Componentes de desktop](../guide/desktop-components#mswipedeck).
