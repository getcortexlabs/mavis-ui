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

## On-demand global registration {#lazy-catalog}

In the next release, change the import path if your app uses global component names across many routes. This entry includes the same services, shared navigation and motion features.

```ts
import { createMavis } from '@getcortexlabs/mavis-web/lazy'
import '@getcortexlabs/mavis-web/style.css'

app.use(createMavis())
```

All 100 names are registered. The entry includes 27 synchronous components, including `MButton`, `MCard` and `MInput`. Vue resolves the other 73 when first rendered. Server rendering waits for the component. On the client, wait for it to mount before using a ref. For synchronous access, keep the main entry or directly import the component on the first screen.

In the test below the on-demand entry starts at **222576 bytes gzip** and totals 405161 across all chunks, compared with 356406 and 385607 for synchronous registration. This helps sessions that use only part of the catalog. For a small page with known controls, prefer `createMavisServices` with local imports.

## New Web projects {#web-starters}

**In the repository for the next release.** The Vite and Nuxt welcome projects import the controls their screen uses. They install `createMavisServices`, preserve theme switching and provide ten SVG icons. The browser can still fetch the font if an application adds a name without an SVG. Switching themes, checking milestones and saving in the tested starter made no request for the 309 KB font.

The Vite welcome entry went from about 404 to 146 KB gzip including Vue. This compares the welcome screen with its previous global registration. The tables below isolate the library and exclude Vue.

### Automatic imports and control styles

This example covers a screen with a button and two icons. In Nuxt, put `vite: { plugins: [jolt(), mavisWeb()] }` in `nuxt.config.ts`. Nuxt supplies the Vue plugin. Install services in an application plugin for each request.

```ts
// vite.config.ts
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { jolt } from '@rafaelaugusto/jolt/vite'
import { mavisWeb } from '@getcortexlabs/mavis-web/vite'

export default defineConfig({ plugins: [jolt(), vue(), mavisWeb()] })
```

```ts
// main.ts
import { createApp } from 'vue'
import { createMavisServices } from '@getcortexlabs/mavis-web/services'
import { IconCheck, IconSun } from '@getcortexlabs/mavis-web/icons'
import '@getcortexlabs/mavis-web/styles/button.css'
import App from './App.vue'

createApp(App)
  .use(createMavisServices({ icons: { sun: IconSun, check: IconCheck }, iconFallback: 'none' }))
  .mount('#app')
```

- `mavisWeb()` resolves literal tags such as `<m-button>` and `<MButton>` in compiled client and SSR Vue templates. Local imports take precedence. Keep explicit imports for screens shared with NativeScript, template type checking and dynamic components. Pass a component to `:is` or register the name with the app. Global registration remains available through `createMavis()`.
- With `mavisWeb({ iconNames: ['sun', 'check'] })`, Vite restricts the font lookup when bundling the core package. Include every name used by controls, validation and dynamic data. A missing name can throw during font lookup. For names from an open-ended API, keep `mavisWeb()`. The public `icons` catalog and the font file stay intact. External SSR dependencies keep their full lookup.
- `jolt()` compiles supported static effects such as `v-motion="'fadeInUp'"` to CSS. Use motion features for runtime values and gestures. For shared navigation, also install `createMavisSharedNavigation()`.
- Styles under `@getcortexlabs/mavis-web/styles/` include `button.css`, `card.css`, `input.css`, `sheet.css` and `controls.css`. Each includes relevant shared rules and accessibility overrides. The last one covers buttons, cards, inputs, badges, links, chips and PIN fields. Include styles for any slot content. For arbitrary components use `base.css` with SVGs or `style.css` with the font fallback. The test button used 1,988 bytes of minified CSS versus 31,855 for the full base.
- SVG export names use `Icon` plus PascalCase, so `arrow-right` becomes `IconArrowRight`. With `iconFallback: 'none'`, supply every icon, including internal control icons, or missing glyphs will be blank. Icon-only buttons still need an `accessibilityLabel`.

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
| MButton                    |      249152 |   106873 |        85829 |     39256 |
| MChip                      |      257556 |   146069 |        88437 |     51503 |
| MCard                      |      165186 |    85409 |        57007 |     30916 |
| MBox · values → coreValues |      175969 |   103838 |        59131 |     36447 |
| MScreen · scroll           |      289914 |   175532 |        97966 |     60090 |
| MScreen · scrollHeader     |      302444 |   271224 |       102768 |     91782 |
| MSheet                     |      332787 |   128085 |       113284 |     46436 |
| createMavis()              |     1108175 |  1089354 |       361613 |    356406 |

The consumer test measures all dependencies of each entry. The `MSheet` controller loads on first open and the pointer light loads on first hover. See [Sheet execution options](../components/sheet#sheet-loading).

### What does one component cost?

The component rows use a Vite page with `createMavisServices` and the named component. The last row registers the full library. We compare base commit `0a4f2498` with this change, both on Jolt RC.28. The numbers are gzipped JavaScript bytes. The total includes every deferred chunk. The button uses the SVG example above.

| Page                             | Initial before | Initial now | Total before | Total now |
| -------------------------------- | -------------: | ----------: | -----------: | --------: |
| MButton                          |          51461 |       39256 |        89797 |     95029 |
| MCard                            |          30687 |       30916 |        60022 |     70010 |
| MIcon                            |          67951 |       32172 |        67951 |     63949 |
| MInput                           |          91624 |       53205 |        97502 |    106395 |
| MButton + MCard                  |          56037 |       44268 |        90553 |     95567 |
| MButton + MCard + MIcon + MInput |          93992 |       57970 |        97940 |    108980 |
| MAnimatedText                    |         157451 |       69807 |       157519 |     69807 |
| MGauge                           |         182774 |       86504 |       199488 |     86603 |
| MCarousel                        |         161165 |       99187 |       163657 |    106567 |
| MNumberFlow                      |         144039 |       79738 |       148140 |     81035 |
| MCalendar                        |         161167 |       60314 |       163659 |    105809 |
| MSearchBar                       |         157461 |       99868 |       157530 |    117391 |
| MSwipeActions                    |         144035 |      111093 |       148139 |    117498 |
| MSwipeDeck                       |         182776 |      106115 |       199490 |    141812 |
| MSheet                           |         111665 |       46436 |       115913 |    117917 |
| createMavis()                    |         377019 |      356406 |       388535 |    385607 |

The `<m-button>` test with `IconSun`, button styles and `iconNames: ['sun']` starts at 30407 JavaScript bytes gzip. The two-control and four-control rows are measured together because the controls share dependencies.

- A modular `MSwipeDeck` requests the image component when it needs a photo. A native HTML image reserves the cover area during loading. The first swipe stays available.
- A modular `MIcon` loads effects when given a surface. A replacement respects the latest name. For immediate effects, install `symbolEffects` with services.
- `MInput` prepares height animation on focus or when showing a message. If the code is still loading, the text appears immediately and a later change can animate the height.
- Buttons and cards listen for global release only during a press. Kanban prepares its drag surface on first grip contact and counts filtered cards towards column limits.

Loading every effect can increase the total for an isolated button, card or field. Full registration with RC.28 now starts below RC.24 with Jolt RC.27. The test in `scripts/check-modular-consumer.mjs` records modules and sizes in `artifacts/release/modular-consumer.json`. Other bundlers may split the code differently.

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
