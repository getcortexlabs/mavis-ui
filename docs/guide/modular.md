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

**In the repository for the next release.** On the Web, a motion surface or region binds when its component mounts, with poses and playback in place: `set`, `animate`, `use`, `refresh` and `supports` on surfaces, `sequence` on regions. A pose taken when a surface binds is applied before the first frame. Every other capability is a feature with its own Jolt code. Each component installs the features it uses, so a page bundles only the motion its components need.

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
| `values`                                                                     | `motionValue`, `springValue`, `bind`, `map`, `mapColor`, `scalar`, `readVelocity`, `animateValue`, `stopValue`, `playbackProgress` |
| `drag`                                                                       | `drag`                                                                                                                             |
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

`allMotionFeatures` lists them all. Features are installed for the document: a feature installed after a surface bound is available to that surface, and nothing waits for a download. A method whose feature is not installed throws an error that names the feature and where to import it. `inspectMavisMotion` installs `diagnostics`.

A page with one `MButton`, installed with `createMavisServices`, `base.css` and an SVG icon map, loads **85.7 KB** of gzip JavaScript, down from 165.4 KB when every surface carried every capability. It keeps the press layer of Jolt's engine and the shimmer and loader of the loading decoration, without drag, scroll, layout or effects. `createMavis()` grows by 3.9 KB, from 356.0 KB to 359.9 KB, for the installation of each feature. Measured with `scripts/check-modular-consumer.mjs` on packed packages: Vite 6.4.5, esbuild minification, Vue external, Jolt 0.1.0-rc.24. The check fails when the one-Button page goes over 90 KB or loads another feature. About 14 KB of it is the icon font's lookup table, described under [Selective Web icons](#selective-web-icons).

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
