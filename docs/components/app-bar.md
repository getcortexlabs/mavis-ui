---
title: AppBar
---

# AppBar

::: info Alpha.10
Available in Mavis alpha.11 for Vue Web and NativeScript. Keep core and renderer versions aligned.
:::

<ComponentPreview component="app-bar" :height="800" />

```vue
<MAppBar title="Library" back><template #actions>…</template></MAppBar>
```

| Property           | Type                   | Default    | Description                                                                                                        |
| ------------------ | ---------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------ |
| `material`         | `solid / glass`        | theme      | Sets the material for this component. See [Bar and speed dial material](../guide/platform-motion#chrome-material). |
| `title`            | `string`               | `required` | Screen heading.                                                                                                    |
| `subtitle`         | `string`               | `—`        | Optional supporting text.                                                                                          |
| `back`             | `boolean`              | `false`    | Shows a back action.                                                                                               |
| `backLabel`        | `string`               | `Back`     | Accessible action label.                                                                                           |
| `navigateBack`     | `() => void / Promise` | `—`        | Overrides the installed navigation back handler.                                                                   |
| `condensed`        | `boolean`              | `—`        | App-owned compact state. Leave it unset to keep the bar static.                                                    |
| `motionScroll`     | `MotionScrollSource`   | `—`        | Condenses with the scroll offset of a Screen; takes precedence over `condensed`.                                   |
| `condenseDistance` | `number`               | `64`       | Scroll distance, in px/DIP, over which the bar condenses.                                                          |

A screen header with `leading` and `actions` slots. The back action awaits the app navigation handler and emits `back` on completion or `error` on failure. Install navigation once with `createRouterNavigation` for Vue Router, Nuxt or vue-router-ns, or pass `navigateBack`. This component does not create a native Page, router, sticky positioning or a second safe-area inset. Native MScreen owns its safe area. Place a header outside scrollable content (or use the existing retained-header recipe) when it must remain visible. The title wraps rather than clipping enlarged text.

## Motion

A bar that condenses keeps its height and its tap targets. The title shrinks toward its leading edge, the subtitle fades upward and the title settles into the space it leaves, while a soft shadow and a hairline lift the bar off the content below. The title stays the page heading and the subtitle stays readable to assistive technology the whole time; only the presentation changes. The back and action buttons keep the Button press and the icon gesture.

Set `condensed` when the app decides, for example after its own scroll check, and the bar animates between the two states. Pass the same `createMotionScrollSource()` the scrolling Screen receives through `motionScroll`, and the bar follows the scroll offset frame by frame instead, over `condenseDistance`. The bar does not become sticky by itself: inside a scrolling Screen it moves with the content, and on the Web a `position: sticky` style keeps it in view while it condenses. With neither prop the bar renders exactly as before.

```vue
<script setup lang="ts">
import { markRaw } from 'vue'
import { createMotionScrollSource } from '@getcortexlabs/mavis-core/experimental'
const scroll = markRaw(createMotionScrollSource())
</script>

<template>
  <MScreen scroll :motionScroll="scroll">
    <MAppBar title="Library" :motionScroll="scroll" style="position: sticky; top: 0" />
    …
  </MScreen>
</template>
```

<<< @/../examples/catalog/shared/demos/AppBarDemo.vue

## Desktop

The bar uses its title as the window title and restores the previous title when it unmounts. Pass the same `motionScroll` to the bar and the scrolling screen. Scrolling past `condenseDistance` shows the compact title and shadow. Scrolling back expands the title. See [Desktop components](../guide/desktop-components#mappbar).
