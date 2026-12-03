---
title: RangeSlider
---

# RangeSlider

::: info Adicionado na alpha.11
Incluído no Mavis 0.1.0-alpha.11 para Vue + Vite, Nuxt e NativeScript iOS/Android. Mantenha core e renderizadores na mesma versão.
:::

<ComponentPreview component="range-slider" :height="850" />

```vue
<MRangeSlider v-model="budget" :min="0" :max="1000" :step="25" label="Budget" />
```

| Prop                      | Type                        | Default             | Descrição                                                             |
| ------------------------- | --------------------------- | ------------------- | --------------------------------------------------------------------- |
| `modelValue / v-model`    | `readonly [number, number]` | `[0, 100]`          | Par ordenado; marcadores não atravessam um ao outro.                  |
| `min / max / step`        | `number`                    | `0 / 100 / 1`       | Limites finitos e passo positivo; aceita decimais.                    |
| `lowerLabel / upperLabel` | `string`                    | `Minimum / Maximum` | Nome de cada extremo.                                                 |
| `formatValue`             | `(number) => string`        | `—`                 | Texto de apresentação; o modelo permanece numérico.                   |
| `disabled / readonly`     | `boolean`                   | `false`             | Impede alterações.                                                    |
| `showValue`               | `boolean`                   | `true`              | Web: um balão acima do marcador que está sendo arrastado ou ajustado. |
| `ticks`                   | `boolean`                   | `false`             | Web: marca cada passo na faixa quando há no máximo vinte.             |

Na Web, dois inputs range compartilham a faixa e mantêm foco e identidade independentes, inclusive quando coincidem. No nativo, marcadores de 48 DIP respondem a pan; campos MNumberInput rotulados oferecem ajuste preciso, teclado e leitor de tela. Jolt anima o feedback dos marcadores nativos. A orientação numérica da faixa é esquerda para direita. Os valores são arredondados ao passo e limitados; entradas não finitas, limites inválidos e pares invertidos são rejeitados.

Na Web, o marcador que você arrasta ou ajusta pelo teclado cresce, e um balão acima dele mostra o valor por `formatValue`, inclinando em movimentos rápidos. A faixa escolhida engrossa enquanto um marcador está seguro e volta ao soltar. O balão é decoração: cada input mantém o próprio texto de valor. No nativo, a faixa engrossa do mesmo jeito e cada marcador cresce sob o dedo. Cores forçadas usam as cores do sistema, e o movimento reduzido mantém o balão e a faixa sem o movimento.

<<< @/../examples/catalog/shared/demos/RangeSliderDemo.vue

## Desktop

No desktop, cada ponta tem seu próprio botão, desenhado com as cores do tema: arraste ou use as setas, Page Up, Page Down, Home e End, e as pontas nunca se cruzam. `showValue` mostra cada valor como dica do seu botão, e um clique no trilho sem arrastar não move nada; veja [Componentes de desktop](../guide/desktop-components#mrangeslider).
