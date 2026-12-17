---
title: ResizablePanels
---

# ResizablePanels

Na Web e no NativeScript, o divisor usa Jolt e aceita uma referência em `gesture`. A velocidade de soltura ajuda a encaixar o divisor perto de uma posição configurada em `snap`.

::: info Adicionado na RC.11.1
Incluído no Mavis 0.1.0-rc.11.1 para Vue + Vite, Nuxt e NativeScript iOS/Android. Mantenha core e renderizadores na mesma versão.
:::

<ComponentPreview component="resizable-panels" :height="850" />

```vue
<MResizablePanels v-model="split" label="Notebook layout" collapsible>
  <template #primary><Notes /></template>
  <template #secondary><Editor /></template>
</MResizablePanels>
```

| Prop                                                          | Tipo                                          | Contrato                                                               |
| ------------------------------------------------------------- | --------------------------------------------- | ---------------------------------------------------------------------- |
| `modelValue / min / max`                                      | `number`                                      | Percentual do primeiro painel: 40 / 20 / 80.                           |
| `orientation / direction`                                     | `'horizontal' or 'vertical' / 'ltr' or 'rtl'` | horizontal / ltr.                                                      |
| `height / step / snap`                                        | `number / number / readonly number[]`         | 360 / 2 / [25,50,75]. Soltar a até 3 pontos percentuais faz o encaixe. |
| `collapsible / disabled`                                      | `boolean`                                     | Ambos false; o primeiro painel recolhido usa valor 0.                  |
| `primaryLabel / secondaryLabel / collapseLabel / expandLabel` | `string`                                      | Nomes dos painéis e controles traduzíveis.                             |

Os slots `primary` e `secondary` continuam montados ao redimensionar, trocar orientação ou recolher. O arraste responde imediatamente; mudanças programáticas, recolhimento e encaixe usam uma mola Jolt. Cada painel tem sua própria rolagem. O modelo controlado permite persistir a preferência na aplicação.

Na Web, o separador tem nome e limites acessíveis. Use setas, Shift+setas e Home/End; Enter alterna o recolhimento. Cancelamento do ponteiro/Escape restaura o valor anterior ao gesto. No nativo, um slider acessível e botões de ajuste complementam o arraste. Redução de movimento altera o layout imediatamente. São dois painéis; composições aninhadas devem manter tamanhos mínimos utilizáveis.

A alça do divisor se alonga ao longo dele e assume a cor primária enquanto é segurada. Cada passo pelo teclado, botão de ajuste e encaixe dá um pequeno empurrão na alça para o lado em que o divisor se move, inclusive nos limites. A alça é decorativa; o valor e o foco do separador não se movem com ela.

<<< @/../examples/catalog/shared/demos/ResizablePanelsDemo.vue

## Desktop

Nos hosts de desktop, o divisor é arrastado com o ponteiro ou movido com as setas, Home e End quando está com o foco, respeitando os mesmos limites, passos e pontos de encaixe; com `collapsible`, Enter recolhe o primeiro painel. O Mac mostra o cursor de redimensionar sobre o divisor, e o Windows mantém a seta. Veja [Componentes de desktop](../guide/desktop-components#mresizablepanels).
