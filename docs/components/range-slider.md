---
title: RangeSlider
---

# RangeSlider

Step feedback is optional. With `hapticOnStep`, changing a step can request a light impact. Browser support, user activation and reduced motion affect delivery. The value and keyboard controls work without vibration.

::: info Added in alpha.11
Included in Mavis 0.1.0-alpha.11 for Vue + Vite, Nuxt and NativeScript iOS/Android. Keep core and renderers on the same version.
:::

<ComponentPreview component="range-slider" :height="850" />

```vue
<MRangeSlider v-model="budget" :min="0" :max="1000" :step="25" label="Budget" />
```

| Prop                      | Type                        | Default             | Description                                                    |
| ------------------------- | --------------------------- | ------------------- | -------------------------------------------------------------- |
| `modelValue / v-model`    | `readonly [number, number]` | `[0, 100]`          | Ordered pair; handles cannot cross.                            |
| `min / max / step`        | `number`                    | `0 / 100 / 1`       | Finite bounds and a positive step; decimals are supported.     |
| `lowerLabel / upperLabel` | `string`                    | `Minimum / Maximum` | Endpoint names.                                                |
| `formatValue`             | `(number) => string`        | `—`                 | Display formatting; the model stays numeric.                   |
| `disabled / readonly`     | `boolean`                   | `false`             | Prevents changes.                                              |
| `showValue`               | `boolean`                   | `true`              | A bubble above the handle being dragged or stepped.            |
| `ticks`                   | `boolean`                   | `false`             | Marks each step along the track when there are at most twenty. |
| `hapticOnStep`            | boolean                     | `false`             | Requests a light pulse when input changes steps.               |

On the Web, each end has its own focusable range input. On iOS and Android, each handle has a 48 DIP touch target and a labelled `MNumberInput` for precise and assistive editing. Handles settle on steps without crossing. The active handle shows a bubble formatted with `formatValue`. Use `:show-value="false"` to remove the bubbles. Bubbles and tick marks are decorative.

A preset moves the control without emitting another input event. `hapticOnStep` depends on device or browser support. Programmatic updates and reduced motion skip vibration. The option has no effect on desktop.

On the Web, edits made before hydration are preserved when the app accepts the new range. The focus decoration is independent of the animation that moves the track.

<<< @/../examples/catalog/shared/demos/RangeSliderDemo.vue

## Desktop

Click the desktop track to move the nearer thumb to that step. Each thumb also responds to dragging and the keyboard, and the ends stay in order. Use `showValue` to show the value in a tooltip. [Desktop components](../guide/desktop-components#mrangeslider).
