---
title: DonutChart
---

# DonutChart

::: info Included in RC.12
Available in Mavis 0.1.0-rc.12 for Vue + Vite, Nuxt and NativeScript. Keep the Mavis packages at the same version.
:::

<ComponentPreview component="donut-chart" :height="1000" />

```vue
<MDonutChart v-model="selected" :segments="segments" label="Hours" animateNumber />
```

| Prop                                    | Type                       | Default                   | Contract                                                                            |
| --------------------------------------- | -------------------------- | ------------------------- | ----------------------------------------------------------------------------------- |
| `segments`                              | readonly DonutSegment[]    | required                  | Unique id, label, nonnegative finite value, optional six-digit HEX color. Up to 24. |
| `modelValue`                            | string or null             | null                      | Selected segment ID; selecting again clears it.                                     |
| `size / strokeWidth`                    | number                     | 220 / 12                  | Diameter 100–800px/DIP, stroke 1–20 in the 100-unit view box.                       |
| `animated / animateNumber / disabled`   | boolean                    | true / false / false      | Jolt arcs, optional numeric presentation and selection lock.                        |
| `formatValue / totalLabel / emptyLabel` | function / string / string | default / Total / No data | App-controlled number formatting and localized text.                                |

Legend buttons expose exact values and rounded percentages immediately; the decorative ring interpolates with Jolt. Stable IDs preserve segment identity. All-zero input shows an empty track, never an invalid division. Empty arrays are valid. The center shows the previewed or selected value, or the total. SVG SSR remains readable before enhancement; native rendering uses Jolt shape layers. Reduced motion settles immediately.

## Motion

The first time the chart is on screen, the ring closes around in one continuous sweep, each discipline picking up where the previous one ends. It plays once; new data morphs the arcs instead. Pointing at a slice, or focusing its legend button, brings it forward, quiets the rest and shows its value in the center, without changing the selection. Clicking or tapping a slice on the ring selects it like its legend button, and the selected slice pulls out slightly from the ring. Rounded ends leave a hairline between slices. Under reduced motion the ring is drawn complete and the center changes at once.

`update:modelValue` → `string | null`.

<<< @/../examples/catalog/shared/demos/DonutChartDemo.vue

On Web, iOS and Android, removing a segment by ID closes its arc before the drawing is released. Its legend entry can fade out at the same time. Reduced motion updates the chart immediately.

## Desktop

The ring is drawn with native arcs: the chosen segment is pulled out and thickened, the others fade, and the legend buttons select a segment from the keyboard. Pointing at the ring neither previews nor selects a segment on desktop, and `animateNumber` has no effect: the number in the middle changes at once; see [Desktop components](../guide/desktop-components#mdonutchart).

A removed segment closes its arc where the surviving segments meet. Reduced motion removes it immediately.
