---
title: Slider
description: 'Slider in Mavis UI. Numeric selection with bounds and integer or fractional steps.'
---

# Slider

`m-slider` · Numeric selection with bounds and integer or fractional steps.

<ComponentPreview component="slider" :height="330" />

## Usage

```vue
<m-slider v-model="temperature" :min="16" :max="28" :step="0.5" label="Temperature" />
```

Values and handlers in this snippet belong to your component. The full example below includes their setup.

## API

| Prop                   | Type                        | Default    | Purpose                                                                                   |
| ---------------------- | --------------------------- | ---------- | ----------------------------------------------------------------------------------------- |
| `modelValue / v-model` | number                      | `0`        | Selected value.                                                                           |
| `min`                  | number                      | `0`        | Lower bound.                                                                              |
| `max`                  | number                      | `100`      | Upper bound.                                                                              |
| `step`                 | number                      | `1`        | Step greater than zero.                                                                   |
| `label`                | string                      | `required` | Accessible control name.                                                                  |
| `disabled`             | boolean                     | `false`    | Prevents interaction.                                                                     |
| `showValue`            | boolean                     | `true`     | Web: shows the value in a bubble above the thumb while it is being changed.               |
| `formatValue`          | `(value: number) => string` | `—`        | Words for the value, used by the bubble and as the accessible value text on every target. |
| `ticks`                | boolean                     | `false`    | Web: marks each step on the track when the range has at most twenty steps.                |

`update:modelValue` emits the numeric value snapped to a step. `min` must be less than `max`; all values must be finite. External values are clamped and snapped for display without automatically rewriting application state. When the range is not divisible by the step, the final step reaches `max`. On the Web, arrow keys, Home and End operate the control.

While a Web slider is dragged or moved by keyboard, its thumb grows and a bubble with the current value springs up above it, leaning against the direction of travel and settling when the movement stops. The bubble is decoration: the range input keeps the value text, the focus ring and the hit target, and `showValue="false"` removes it. NativeScript uses the platform slider, where the bubble and ticks are not drawn; `formatValue` still provides its accessibility value.

## Full example

This file also runs in the NativeScript catalog and the Web preview.

<details>
<summary>View source</summary>

<<< @/../examples/catalog/shared/demos/SliderDemo.vue

</details>

## In context

[See the components in a complete vehicle controls screen](../showcase/vehicle).

[Snapping and controlled value rules](../guide/component-contract#controlled-values).

[Accessible names, focus and screen-reader checks](../guide/accessibility).

## Desktop

On the desktop the slider is drawn with the colours of the theme, not the slider of the system: drag the thumb or use the arrow keys, Page Up, Page Down, Home and End, always on its steps. `showValue` shows the value as the tooltip of the control instead of a bubble, and a click on the track without a drag does not move the thumb; see [Desktop components](../guide/desktop-components#mslider).
