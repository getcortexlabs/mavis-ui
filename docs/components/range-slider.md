---
title: RangeSlider
---

# RangeSlider

::: info Added in alpha.11
Included in Mavis 0.1.0-alpha.11 for Vue + Vite, Nuxt and NativeScript iOS/Android. Keep core and renderers on the same version.
:::

<ComponentPreview component="range-slider" :height="850" />

```vue
<MRangeSlider v-model="budget" :min="0" :max="1000" :step="25" label="Budget" />
```

| Prop                      | Type                        | Default             | Description                                                         |
| ------------------------- | --------------------------- | ------------------- | ------------------------------------------------------------------- |
| `modelValue / v-model`    | `readonly [number, number]` | `[0, 100]`          | Ordered pair; handles cannot cross.                                 |
| `min / max / step`        | `number`                    | `0 / 100 / 1`       | Finite bounds and a positive step; decimals are supported.          |
| `lowerLabel / upperLabel` | `string`                    | `Minimum / Maximum` | Endpoint names.                                                     |
| `formatValue`             | `(number) => string`        | `—`                 | Display formatting; the model stays numeric.                        |
| `disabled / readonly`     | `boolean`                   | `false`             | Prevents changes.                                                   |
| `showValue`               | `boolean`                   | `true`              | Web: a bubble above the handle being dragged or stepped.            |
| `ticks`                   | `boolean`                   | `false`             | Web: marks each step along the track when there are at most twenty. |

On Web, two range inputs share the track while keeping independent focus and identity, even when they overlap. Native 48-DIP touch handles respond to pan; labelled MNumberInput fields provide precise editing, keyboard and assistive access. Jolt animates native handle feedback. The numeric track runs left to right. Values snap and clamp; nonfinite values, invalid bounds and reversed pairs are rejected.

On Web, the handle you drag or step with the keyboard grows, and a bubble above it shows the value through `formatValue`, leaning with quick moves. The chosen band thickens while a handle is held and settles when you let go. The bubble is decoration: each input keeps its own value text. On native, the band thickens the same way and each handle grows under the finger. Forced colors use system colors, and reduced motion keeps the bubble and band without the movement.

<<< @/../examples/catalog/shared/demos/RangeSliderDemo.vue

## Desktop

On the desktop each end is a thumb of its own, drawn with the colours of the theme: drag it or use the arrow keys, Page Up, Page Down, Home and End, and the ends never cross. `showValue` shows each value as the tooltip of its thumb, and a click on the track without a drag moves nothing; see [Desktop components](../guide/desktop-components#mrangeslider).
