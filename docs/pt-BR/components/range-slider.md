---
title: RangeSlider
---

# RangeSlider

O retorno tátil é opcional. Com `hapticOnStep`, mudar de passo pode solicitar uma vibração leve. O suporte do navegador, a interação do usuário e o movimento reduzido influenciam a resposta. O valor e os controles de teclado funcionam sem vibração.

::: info Adicionado na alpha.11
Incluído no Mavis 0.1.0-alpha.11 para Vue + Vite, Nuxt e NativeScript iOS/Android. Mantenha core e renderizadores na mesma versão.
:::

<ComponentPreview component="range-slider" :height="850" />

```vue
<MRangeSlider v-model="budget" :min="0" :max="1000" :step="25" label="Budget" />
```

| Prop                      | Type                        | Default             | Descrição                                                        |
| ------------------------- | --------------------------- | ------------------- | ---------------------------------------------------------------- |
| `modelValue / v-model`    | `readonly [number, number]` | `[0, 100]`          | Par ordenado; marcadores não atravessam um ao outro.             |
| `min / max / step`        | `number`                    | `0 / 100 / 1`       | Limites finitos e passo positivo; aceita decimais.               |
| `lowerLabel / upperLabel` | `string`                    | `Minimum / Maximum` | Nome de cada extremo.                                            |
| `formatValue`             | `(number) => string`        | `—`                 | Texto de apresentação; o modelo permanece numérico.              |
| `disabled / readonly`     | `boolean`                   | `false`             | Impede alterações.                                               |
| `showValue`               | `boolean`                   | `true`              | Um balão acima do marcador que está sendo arrastado ou ajustado. |
| `ticks`                   | `boolean`                   | `false`             | Marca cada passo na faixa quando há no máximo vinte.             |
| `hapticOnStep`            | boolean                     | `false`             | Solicita um pulso leve ao mudar de passo por interação.          |

Na Web, cada ponta tem um controle de intervalo com foco próprio. No iOS e no Android, cada ponta tem uma área de toque de 48 DIP e um `MNumberInput` rotulado para edição precisa e leitura assistiva. As pontas se ajustam aos passos sem se cruzar. O balão mostra `formatValue` na ponta ativa. Use `:show-value="false"` para remover os balões. As marcas de `ticks` e os balões são decorativos.

Uma alteração pelo aplicativo move o controle sem emitir outro evento. `hapticOnStep` depende do suporte do aparelho ou navegador. Mudanças programáticas e movimento reduzido não solicitam vibração. No desktop essa opção não tem efeito.

Na Web, uma edição feita antes da hidratação é preservada quando o aplicativo aceita o novo intervalo. A decoração de foco fica separada da animação que move a faixa.

<<< @/../examples/catalog/shared/demos/RangeSliderDemo.vue

## Desktop

Clique no trilho para mover a ponta mais próxima até aquele passo. No desktop, as duas pontas também respondem ao arraste e ao teclado, preservando a ordem do intervalo. Use `showValue` para mostrar o valor em uma dica. [Componentes de desktop](../guide/desktop-components#mrangeslider).
