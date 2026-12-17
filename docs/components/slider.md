---
title: Slider
description: 'Slider in Mavis UI. Numeric selection with bounds and integer or fractional steps.'
---

# Slider

Step feedback is optional. With `hapticOnStep`, changing a step can request a light impact. Browser support, user activation and reduced motion affect delivery. The value and keyboard controls work without vibration.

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
| `showValue`            | boolean                     | `true`     | Shows the value in a bubble above the thumb while it is being changed.                    |
| `formatValue`          | `(value: number) => string` | `—`        | Words for the value, used by the bubble and as the accessible value text on every target. |
| `ticks`                | boolean                     | `false`    | Marks each step on the track when the range has at most twenty steps.                     |
| `hapticOnStep`         | boolean                     | `false`    | Requests a light pulse when input changes steps.                                          |

`update:modelValue` emits the numeric value snapped to a step. `min` must be less than `max`; all values must be finite. External values are clamped and snapped for display without automatically rewriting application state. When the range is not divisible by the step, the final step reaches `max`. On the Web, arrow keys, Home and End operate the control.

On the Web, iOS and Android, hold or move the thumb to see the bubble. Use `:show-value="false"` to remove it. With `ticks`, the track marks ranges of up to 20 steps. Both decorations stay out of assistive navigation. The platform control keeps focus and adjust actions. `formatValue` supplies its spoken value.

On iOS and Android, the slider listens for touches to show the bubble only while the control is loaded and enabled. Leaving the screen clears the bubble and its timer.

A preset moves the control without emitting another input event. `hapticOnStep` depends on device or browser support. Programmatic updates and reduced motion skip vibration. The option has no effect on desktop.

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

Click the desktop track to move the thumb to the nearest step. Drag the thumb or use the arrow keys, Page Up, Page Down, Home and End for further adjustments. Use `showValue` to show the value in a tooltip. [Desktop components](../guide/desktop-components#mslider).
