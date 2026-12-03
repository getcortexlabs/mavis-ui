---
title: SortableList
---

# SortableList

::: info Adicionado na RC.11.1
Incluído no Mavis 0.1.0-rc.11.1 para Vue + Vite, Nuxt e NativeScript iOS/Android. Mantenha core e renderizadores na mesma versão.
:::

<ComponentPreview component="sortable-list" :height="850" />

```vue
<MSortableList v-model="tracks" itemKey="id" :itemLabel="(track) => track.title" label="Playlist">
  <template #default="{ item }"><MText :text="item.title" /></template>
</MSortableList>
```

| Prop                                                     | Tipo                                 | Contrato                                               |
| -------------------------------------------------------- | ------------------------------------ | ------------------------------------------------------ |
| `modelValue / itemKey`                                   | `readonly T[] / keyof T or function` | Array controlado; chaves únicas e estáveis, padrão id. |
| `itemLabel`                                              | `(item: T) => string`                | Nome acessível da linha; usa a chave quando omitido.   |
| `height / disabled`                                      | `number / boolean`                   | 360 / false. Área rolável com altura limitada.         |
| `handleLabel / moveUpLabel / moveDownLabel / emptyLabel` | `string`                             | Controles traduzíveis.                                 |
| `orientation / direction` | `vertical / horizontal`, `ltr / rtl` | A lista começa na vertical. Na horizontal, as faixas rolam e mudam de posição na ordem lógica declarada. |
| `gridColumns` | `number` | O padrão é 1. Na Web, escolha duas ou mais colunas iguais em uma área com rolagem vertical. O renderizador nativo oferece a lista linear. |
| `gesture` | `MotionGesture` | Experimental. Recebe o toque longo da alça, para [relações entre gestos](/pt-BR/guide/platform-motion#relacoes-entre-gestos). |

Arraste pela alça dedicada. O Jolt cuida da elevação, deslocamento dos vizinhos, rolagem nas bordas e cancelamento; a aplicação aceita a ordem pelo `v-model`. Os botões de mover oferecem a mesma operação sem arraste. `reorder` emite `{ key, beforeKey, fromIndex, toIndex }`; identidades inexistentes e movimentos sem mudança não confirmam. O array recebido não é modificado.

O slot padrão recebe `{ item, index, itemKey }`; filhos com estado mantêm sua identidade ao mover. O slot `empty` substitui a mensagem vazia. Mudanças nos dados ou desativação cancelam o gesto. As linhas ficam montadas: use para playlists, prioridades e etapas, não como lista virtualizada ou Kanban entre colunas.

Uma linha movida acende onde chega e volta ao normal, seja por arraste, pelos botões de mover ou pelo teclado. Linhas adicionadas depois da primeira renderização brilham uma vez ao chegar, em sequência. O brilho é uma camada decorativa atrás do conteúdo e só muda a opacidade, por isso também aparece com movimento reduzido. No NativeScript, soltar uma linha gera um toque háptico leve.

### Gravações do catálogo

O navegador arrasta uma faixa da direita para a esquerda. O catálogo nativo muda de orientação e desloca uma faixa pelo comando acessível.

**Chromium**

<video controls playsinline preload="none" aria-label="Chromium" src="/media/horizontal-sortable-web-en.mp4" style="width:100%;max-width:640px;border-radius:16px"></video>

**Simulador iOS**

<video controls playsinline preload="none" aria-label="Simulador iOS" src="/media/horizontal-sortable-ios-en.mp4" style="width:100%;max-width:640px;border-radius:16px"></video>

**Emulador Android**

<video controls playsinline preload="none" aria-label="Emulador Android" src="/media/horizontal-sortable-android-en.mp4" style="width:100%;max-width:640px;border-radius:16px"></video>

### Arraste entre linhas da grade na Web

Use `:gridColumns="2"` para distribuir os itens montados em duas colunas iguais. O Jolt mede as células na ordem do DOM e emite o mesmo evento por chave da lista linear. Os botões e o teclado seguem essa ordem. Uma mudança de layout durante o arraste cancela o movimento. No nativo, a grade reordenável depende de uma fonte baseada em CollectionView.

No Chromium, a faixa é arrastada para a segunda linha e volta ao início pelo teclado.

<video controls playsinline preload="none" aria-label="Chromium" src="/media/sortable-grid-web-pt.mp4" style="width:100%;max-width:640px;border-radius:16px"></video>

<<< @/../examples/catalog/shared/demos/SortableListDemo.vue

Na Web, no iOS e no Android, remover um item com chave anima sua saída. Se a linha removida tinha foco, a lista tenta passá-lo para uma vizinha que permaneceu. Reordenar um item preserva sua identidade.

## Desktop

A alça de cada item é arrastada com o ponteiro ou responde às setas do teclado, e os botões de mover fazem o mesmo; `gridColumns` organiza os itens em grade. `direction: 'rtl'` ainda não espelha a lista no desktop, e `gesture` não tem efeito. Veja [Componentes de desktop](../guide/desktop-components#msortablelist).

As linhas deslizam para a nova posição depois de uma reordenação e desaparecem gradualmente ao serem removidas.
