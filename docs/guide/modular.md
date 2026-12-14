---
title: Modular installation
description: Application services, local components and selective Web icons.
---

# Modular installation

**Included in RC.12.** `createMavisServices` installs application-scoped theme/appearance and Toast services without registering any global components. Import the components used by each Vue screen locally.

```ts
import { createApp } from 'vue'
import { createMavisServices } from '@getcortexlabs/mavis-web/services'
import '@getcortexlabs/mavis-web/style.css'
import App from './App.vue'

createApp(App).use(createMavisServices()).mount('#app')
```

```vue
<script setup lang="ts">
import { MButton, MColumn, MText } from '@getcortexlabs/mavis-web'
</script>
<template>
  <MColumn gap="md"><MText>A local component</MText><MButton>Continue</MButton></MColumn>
</template>
```

On NativeScript, use `@getcortexlabs/mavis/vue/services` for services and import components from `@getcortexlabs/mavis/vue`. `claimSystemBack`, appearance, themes and Toast options retain their existing meanings. Each app/request owns its context and cleans it up on unmount. Use MScreen where native layers need a host.

The existing `createMavis()` still registers the complete catalog. `createMavis({ components: false })` skips registration, and `createMavis({ components: { MButton, MText } })` registers only that map. To let a bundler omit the full component registry, import `createMavisServices` from the services entry. Individual components may still include their own dependencies, such as icons or Jolt. This does not make Jolt an optional peer.

On the Web, the services entry does not include shared navigation, so it stays free of Jolt. To fly `sharedTag` boxes between routes, also install `createMavisSharedNavigation()` from `@getcortexlabs/mavis-web`; it takes the options `createMavis({ sharedNavigation })` takes. Without it, `useSharedNavigation()` still changes the route, without a flight.

## Web motion features

**Available since Mavis 0.1.0-rc.23.** On the Web, a motion surface or region binds when its component mounts, with poses and playback in place: `set`, `animate`, `use`, `refresh` and `supports` on surfaces, `sequence` on regions. A pose taken when a surface binds is applied before the first frame. Every other capability is a feature with its own Jolt code. Each component installs the features it uses, so a page bundles only the motion its components need.

`createMavis()` installs every feature. With `createMavisServices`, pass the features your own surfaces and regions call:

```ts
import { createMavisServices } from '@getcortexlabs/mavis-web/services'
import { drag, values } from '@getcortexlabs/mavis-web/motion'

createApp(App)
  .use(createMavisServices({ motion: [values, drag] }))
  .mount('#app')
```

| Feature                                                                      | Methods                                                                                                                            |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `coreValues`                                                                 | All the value methods below except `playbackProgress`                                                                              |
| `engine`                                                                     | Application layers, paths, gravity and shadows                                                                                     |
| `values`                                                                     | `motionValue`, `springValue`, `bind`, `map`, `mapColor`, `scalar`, `readVelocity`, `animateValue`, `stopValue`, `playbackProgress` |
| `drag`                                                                       | `drag` (automatically includes `values` in the next release)                                                                       |
| `pointer`                                                                    | `pointerFollow`; installs `values`                                                                                                 |
| `decay`                                                                      | `decay`                                                                                                                            |
| `sensors`                                                                    | `sensor`; installs `values`                                                                                                        |
| `haptics`                                                                    | `haptic`                                                                                                                           |
| `scroll`                                                                     | `scrollLinked`, `scrollSection`                                                                                                    |
| `particles`                                                                  | `particles`, `confetti`                                                                                                            |
| `blur`, `glass`, `liquid`, `drawing`, `gradient`, `gradientText`, `circular` | The method of the same name                                                                                                        |
| `shapes`                                                                     | `shape`                                                                                                                            |
| `imageEffects`                                                               | `imageEffect`                                                                                                                      |
| `symbolEffects`                                                              | `symbolEffect`                                                                                                                     |
| `text`                                                                       | `animateText`, `rollTo`                                                                                                            |
| `loading`                                                                    | `shimmer`, `loader`                                                                                                                |
| `keyboard`                                                                   | `followKeyboard`; region `onKeyboard`                                                                                              |
| `layout`                                                                     | Region `animateLayout`                                                                                                             |
| `sharedLayout`, `states`, `reorder`, `scrollHeader`, `diagnostics`           | The region method of the same name                                                                                                 |
| `viewport`                                                                   | Region `viewportEnter`                                                                                                             |
| `timeline`                                                                   | Region `timeline`, `seekableTimeline`                                                                                              |
| `physics`                                                                    | Region `physicsWorld`                                                                                                              |

`allMotionFeatures` lists every feature. A surface can use features installed after it binds. A missing method reports which feature to import. `inspectMavisMotion` installs `diagnostics`.

### Initial page size

**In the repository for the next release**, plain `MButton`, `MChip` and `MCard` use the Jolt RC.28 core. For values and scrolling, use `createMavisServices({ motion: [coreValues, scroll] })` with the features from `@getcortexlabs/mavis-web/motion`. Use `values` if you need `playbackProgress`. Include `engine` at installation for custom layers or advanced options on the first frame.

Declaring a `motionSurface` on a pressable control loads the engine to compose the application's scale with press feedback. Input stays immediate while the engine loads. Feedback starts only if the control is still pressed. The button loading decoration, width transition and first screen toast load their modules on demand. Moving values stay with the region until its last owner releases the context.

The table compares initial JavaScript bytes in Mavis RC.24 with Jolt RC.27 and this checkout with Jolt RC.28. The measurement uses Vite 6.4.5 with esbuild and Vue external. The button uses an SVG map and `base.css`. The counts exclude CSS, fonts and deferred chunks.

| Page                       | Before, min | Now, min | Before, gzip | Now, gzip |
| -------------------------- | ----------: | -------: | -----------: | --------: |
| MButton                    |      249152 |   106552 |        85829 |     39185 |
| MChip                      |      257556 |   145685 |        88437 |     51411 |
| MCard                      |      165186 |    85088 |        57007 |     30866 |
| MBox · values → coreValues |      175969 |   103838 |        59131 |     36447 |
| MScreen · scroll           |      289914 |   175475 |        97966 |     60074 |
| MScreen · scrollHeader     |      302444 |   271163 |       102768 |     91770 |
| MSheet                     |      332787 |   295090 |       113284 |    101093 |
| createMavis()              |     1108175 |  1135827 |       361613 |    371934 |

The consumer test keeps the engine out of the first five pages at startup and checks for one copy with explicit layers, a header or a sheet. `MSheet` retains the complete entry to choose between native scrolling and gestures. The button and card load the pointer light on first hover.

### What does one component cost?

The component rows use a Vite page with `createMavisServices` and the named component. The last row registers the full library. We compare base commit `0a4f2498` with this change, both on Jolt RC.28. The numbers are gzipped JavaScript bytes. The total includes every deferred chunk. The button uses the SVG example above.

| Page          | Initial before | Initial now | Total before | Total now |
| ------------- | -------------: | ----------: | -----------: | --------: |
| MButton       |          51461 |       39185 |        89797 |     94981 |
| MCard         |          30687 |       30866 |        60022 |     69952 |
| MAnimatedText |         157451 |       69814 |       157519 |     69814 |
| MGauge        |         182774 |       85565 |       199488 |     85565 |
| MCarousel     |         161165 |       99155 |       163657 |    106519 |
| MNumberFlow   |         144039 |       79930 |       148140 |     79930 |
| MCalendar     |         161167 |       89831 |       163659 |    105062 |
| MSearchBar    |         157461 |      102969 |       157530 |    116566 |
| MSwipeActions |         144035 |      111036 |       148139 |    117450 |
| MSwipeDeck    |         182776 |      119648 |       199490 |    140426 |
| MSheet        |         111665 |      101093 |       115913 |    117071 |
| createMavis() |         377019 |      371934 |       388535 |    384190 |

The button loads less code on first visit. If a user activates every effect, pointer tracking and motion support increase the total for the button and card. Full registration shrank on both measures against the base commit and still exceeds RC.24 with Jolt RC.27. The test in `scripts/check-modular-consumer.mjs` records the modules and sizes in `artifacts/release/modular-consumer.json`. Other bundlers may split the code differently.

## Selective Web icons

Pass a map of SVG Vue components keyed by Mavis icon names. Import only the icons your application needs; Mavis does not depend on a second icon package.

```ts
import { createMavisServices } from '@getcortexlabs/mavis-web/services'
import SearchIcon from './icons/SearchIcon.vue'
import CloseIcon from './icons/CloseIcon.vue'
import '@getcortexlabs/mavis-web/base.css'

const services = createMavisServices({
  icons: { search: SearchIcon, x: CloseIcon },
  iconFallback: 'none',
})
```

MIcon and Button adornments use the same app-scoped map. SVG components receive width/height and decorative accessibility attributes; MIcon retains the label on its wrapper. Prefer currentColor in custom SVGs. Missing map entries use the existing font by default; `iconFallback: 'none'` renders no glyph for missing entries. Include icons used internally by controls, such as Sheet's `x`, or keep the font fallback.

`style.css` includes all existing styles and the Lucide font definition. `base.css` contains the same component styles without a font URL. Add `icons.css` if you want the font separately. Using base.css with a complete SVG map and no font fallback avoids bundling/downloading the full icon font. The optional fallback JavaScript can remain in bundles; supplying a map alone is not a promise to eliminate its lookup table. NativeScript keeps the bundled font; SVG selection is Web-only.
