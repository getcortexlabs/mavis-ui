---
title: Chart
---

# Chart

::: info Added in alpha.11
Included in Mavis 0.1.0-alpha.11 for Vue + Vite, Nuxt and NativeScript iOS/Android. Keep core and renderers on the same version.
:::

<ComponentPreview component="chart" :height="1000" />

```vue
<MChart
  v-model="selection"
  v-model:hiddenSeries="hidden"
  :categories="days"
  :series="series"
  label="Activity"
  type="line"
/>
```

| Prop                                                                     | Type                                                | Default        | Description                                                                      |
| ------------------------------------------------------------------------ | --------------------------------------------------- | -------------- | -------------------------------------------------------------------------------- |
| `categories / series`                                                    | `readonly ChartCategory[] / readonly ChartSeries[]` | required       | Stable keys and labels; each series has one finite number or null per category.  |
| `type / height`                                                          | `line or bar / number`                              | line / 240     | Plot type and height (120–800 px/DIP). Up to 100 categories and 8 series.        |
| `domain`                                                                 | `readonly [number, number]`                         | automatic      | Increasing finite bounds containing all values. Automatic domain includes zero.  |
| `modelValue / hiddenSeries`                                              | `ChartSelection or null / readonly ChoiceValue[]`   | null / []      | Selection by { category, series } key and controlled legend visibility.          |
| `formatValue / showData`                                                 | `function / boolean`                                | string / false | Formatting callback and initial textual data expansion.                          |
| `animated`                                                               | `boolean`                                           | `true`         | Entrance, data changes and emphasis with Jolt. `false` draws the finished chart. |
| `label / description / categoryLabel / seriesLabel`                      | `string`                                            | see source     | Heading, context and accessible selection labels.                                |
| `showDataLabel / hideDataLabel / emptyLabel / missingLabel / clearLabel` | `string`                                            | English labels | Localizable actions and empty/missing states.                                    |

Categorical line and grouped bar charts share the same normalized geometry. Null creates a gap, never an invented zero. Negative values share a zero baseline; hiding a series keeps the domain stable. Web uses SVG; native uses bounded native shapes, without a WebView. Tap/click chooses a nearby series, and labelled selectors provide an alternative on every platform. Show data exposes all values, including hidden series. Values move between data sets by identity; axes do not interpolate. Colors are six-digit hex or theme defaults; color is supplemented by labels and textual values. This first version does not implement time axes, zoom, stacking, financial charts or streaming-scale datasets.

## Motion

The first time a chart is on screen, lines draw themselves from left to right with each point appearing as the line reaches it, and bars grow from the baseline one day after another. It happens once per chart: new data, a resize, a theme change or a hidden series never replay it, and switching between lines and bars redraws only the new marks. A chart mounted below the fold waits until it is scrolled into view; server-rendered charts already on screen stay as they are.

Pointing at a point or bar brings its series forward: the line gets heavier, the point grows and the other series step back. On touch, a tap selects as before and the selection gets the same emphasis. The summary under the plot rolls up toward a larger value and down toward a smaller one, while its text and announcement change at once. Under reduced motion the chart is drawn complete and emphasis changes without travel.

Events: `update:modelValue(ChartSelection or null)`, `update:hiddenSeries(ChoiceValue[])`.

<<< @/../examples/catalog/shared/demos/ChartDemo.vue

## Desktop

On the Mac and on Windows the chart draws its grid, lines, bars and points as native vector shapes from the same geometry as the other platforms. The plot is one control: the arrow keys move between points and announce each one, Return selects it, moving the focus elsewhere clears the point the keys reached, and the pointer shows the values of a category in a tooltip above the plot. It fades in once instead of drawing its lines, a change of data is drawn at once, and `categoryLabel` and `seriesLabel` have no effect because there are no selectors; see [Desktop components](../guide/desktop-components#mchart).
