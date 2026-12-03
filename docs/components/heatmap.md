---
title: Heatmap
---

# Heatmap

::: info RC.12.1
Included in RC.12.1 for Vue + Vite, Nuxt and NativeScript.
:::

<ComponentPreview component="heatmap" :height="1100" />

```vue
<MHeatmap v-model="selected" :start="start" :end="end" :values="values" label="Practice" />
```

| Prop                                | Type                         | Default               | Contract                                                                                               |
| ----------------------------------- | ---------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------ |
| `start / end`                       | CivilDate                    | required              | Inclusive ISO civil dates; range 1–366 days. No time zone conversion.                                  |
| `values`                            | readonly HeatmapValue[]      | required              | Unique date, nonnegative finite value or null; optional label and disabled. Missing differs from zero. |
| `modelValue`                        | CivilDate \| null            | null                  | Controlled selected day.                                                                               |
| `colors / cellSize / weekStartsOn`  | string[] / number / 0\|1     | theme / 28 / 1        | Theme scale or 2–8 six-digit HEX colors; 28–80px/DIP cells; Sunday or Monday first.                    |
| `locale`                            | en-US \| pt-BR               | en-US                 | Language of month and weekday labels. `weekStartsOn` controls the first day.                           |
| `animated / disabled / formatValue` | boolean / boolean / function | true / false / String | Jolt color interpolation, selection lock and value formatting.                                         |
| `label / id`                        | string                       | required / optional   | Accessible component name and optional stable ID.                                                      |

Dates are laid out in week columns with month and weekday labels. The default five-color scale follows the active theme’s `elevated` and `primary` colors, including theme changes; set `colors` for an explicit palette. Each day is a named control with its exact value; View data exposes a linear text alternative. Arrow keys move by day/week, Home/End to the first/last day. The first color is reserved for zero; positive values use the remaining stops; absent or null values remain unpainted. Jolt interpolates the cell paint while accessible values update immediately. Reduced motion settles immediately. Long periods scroll horizontally inside the component.

`update:modelValue` → `CivilDate`.

## Motion

The first time the calendar is on screen, the days light up in a wave across the weeks, with a slight lean down each column. It plays once; a theme change or new values repaint the cells instead. A heatmap below the fold waits until it is scrolled into view. Pointing at a day lifts it slightly, and a newly selected day gives a small bump. Motion uses Jolt and respects reduced motion, which shows the calendar complete. Use `:animated="false"` for static presentation.

<<< @/../examples/catalog/shared/demos/HeatmapDemo.vue

## Desktop

On desktop the calendar is one control: the arrow keys move a day or a week at a time and announce the day, Return selects it, moving the focus elsewhere clears the day the keys reached, and the pointer shows the day in a tooltip. Days that cannot be chosen are skipped, the data list keeps every day reachable as a button, and the calendar fades in once instead of lighting up in a wave; see [Desktop components](../guide/desktop-components#mheatmap).
