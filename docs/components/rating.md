---
title: Rating
---

# Rating

::: info Added in alpha.11
Included in Mavis 0.1.0-alpha.11 for Vue + Vite, Nuxt and NativeScript iOS/Android. Keep core and renderers on the same version.
:::

<ComponentPreview component="rating" :height="850" />

```vue
<MRating v-model="score" :step="0.5" label="How was your stay?" />
```

| Prop                     | Type                     | Default               | Description                                    |
| ------------------------ | ------------------------ | --------------------- | ---------------------------------------------- |
| `modelValue / v-model`   | `number`                 | `0`                   | Rating from zero through max.                  |
| `max / step`             | `number / 1 or 0.5`      | `5 / 1`               | One to ten stars, whole or half increments.    |
| `readonly / disabled`    | `boolean`                | `false`               | Summary without controls or disabled controls. |
| `clearable / clearLabel` | `boolean / string`       | `true / Clear rating` | Explicit action to clear.                      |
| `formatValue`            | `(value, max) => string` | `—`                   | Score text and accessible names.               |

Actionable stars choose whole values and use MButton’s Jolt feedback. Stars that light together rise one after another, so choosing four from one reads as a single gesture; stars that go out settle back without the cascade. With step 0.5, a slider selects half stars by touch, keyboard or assistive input. Readonly displays icons and a textual score without actions. Values clamp and snap; use the numeric model rather than extracting icon text.

<<< @/../examples/catalog/shared/demos/RatingDemo.vue

## Desktop

On the desktop each star is a button drawn with the colours of the theme, reached with Tab and chosen with a click or Space; half steps add a slider, as on the other targets. The stars tilt and rise in turn as they light up, as on the other targets; see [Desktop components](../guide/desktop-components#mrating).
