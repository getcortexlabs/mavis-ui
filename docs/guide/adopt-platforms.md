---
title: Add a platform to an existing app
description: Add Web or NativeScript without moving an existing Mavis application, and declare platform differences in shared Vue screens.
---

# Add a platform to an existing app

New hosts use Jolt `0.1.0-rc.30`. Adding a platform leaves existing packages and lockfiles in place. Update each existing host separately before rebuilding it.

::: info Alpha.10
These commands and APIs are included in Mavis RC.12. Keep core, renderers and the creator at the same version. Run the commands below with `npx @getcortexlabs/create-mavis@0.1.0-rc.26` in place of `create-mavis`, or use the CLI installed in your project.
:::

## Add iOS and Android to Vue or Nuxt

Run inside the existing Web package:

```sh
create-mavis --add-native --dry-run
create-mavis --add-native
```

The command detects Vue + Vite or Nuxt and npm, pnpm or Yarn. It creates an isolated `apps/mobile` project with NativeScript-Vue, the native Mavis renderer, Android/iOS build configuration and a working starter. Existing Web sources, routes, configuration and lockfiles stay in place. The root package gains `install:mobile`, `ios` and `android` scripts. Instructions use the selected manager; dependencies are installed only with `--install` or the generated installation command.

To use an existing screen directly:

```sh
create-mavis --add-native --screen src/screens/Search.vue
```

The new host imports that file; it does not copy it. A top-level `MScreen` is detected and placed inside a native `Frame`. Content such as `MColumn` is wrapped in one `MScreen`. Use `--screen-root screen` or `--screen-root content` when the screen owns its page indirectly. Native `Frame`/`Page` entry components are not portable screen inputs.

The audit follows relative imports and reports browser globals, platform-specific imports, HTML and CSS. Findings are review tasks, not automatic conversions. Provide the selected screen's required props, service injections, custom aliases and routing in the new host entry. A Nuxt page using Nuxt-only composables needs an adapter before it can run natively.

## Add Web to NativeScript

Run inside the existing NativeScript-Vue package:

```sh
create-mavis --add-web
# Or Nuxt with server rendering:
create-mavis --add-web --web nuxt --rendering ssr
# Static Nuxt output is also supported:
create-mavis --add-web --web nuxt --rendering ssg --dry-run
```

This creates `apps/web` and adds `install:web`, `dev:web`, `build:web` and `preview:web` scripts. `--screen` works in this direction too. The native app keeps its entry, package manifest dependencies and build configuration. Vue + Vite uses client rendering; Nuxt supports SSR/SSG.

Both commands support `--package-manager npm|pnpm|yarn`, `--dry-run`, `--json`, `--yes`, `--install` and `--no-install`. A TTY shows the file plan and asks before applying it. A noninteractive command applies its explicit request; use `--dry-run` to inspect it first. Repeating the same command preserves edited host files and reports that the target already exists. Conflicting paths/scripts, different target choices, unsupported Mavis baselines and workspace roots are reported before writing. The creator does not silently upgrade or downgrade an existing renderer. In a monorepo, run from a standalone host package and keep the new renderer outside any parent workspace glob that would hoist both Vue runtimes.

The existing `--check-portability`, `--fix-imports` and `--fix-imports --write` commands remain separate. Import migration still requires a configured `#mavis` facade in both hosts. The add-target command does not rewrite arbitrary Web build configuration or migrate existing imports. The auditor now distinguishes `.ts`/`.mts`/`.cts`, TSX/JSX and Vue script languages, so a TypeScript generic such as `<T>(value: T) => value` is not parsed as JSX.

NativeScript still requires platform tooling: Android SDK/JDK, and macOS/Xcode for iOS. The CLI prepares the project; it does not install SDKs, configure signing or deploy an application.

## Add macOS or Windows

Use `create-mavis --add-macos` for AppKit or `create-mavis --add-windows` for XAML. Review the preview and add `--write` to apply it. The preview checks the entry and what it imports, and `--starter` writes a first screen that fits the [desktop contract](./desktop-components) when the project has none. See the [NativeScript desktop guide](./native-desktop).

## Show content on selected platforms

`createMavis()` and services-only installation provide platform identity automatically. Import the shared APIs from `@getcortexlabs/mavis-core/vue`; both renderer entry points also export them. This works with named imports and `components: false`. New RC.12 projects export these APIs through `#mavis`. Add explicit re-exports to older facades after upgrading their packages.

```vue
<script setup lang="ts">
import { MPlatform, useMavisPlatform } from '@getcortexlabs/mavis-core/vue'
const { isNative } = useMavisPlatform()
</script>

<template>
  <MPlatform only="web"><MButton text="Print" /></MPlatform>
  <MPlatform only="native"><MButton text="Share" /></MPlatform>
  <MPlatform only="desktop"><MButton text="Open in a new window" /></MPlatform>
  <MPlatform :only="['ios', 'android']">
    <MText>App content</MText>
    <template #fallback><MText>Browser content</MText></template>
  </MPlatform>
  <MButton v-if="isNative" text="Open camera" />
</template>
```

`only` requires `web`, `native`, `ios`, `android`, `desktop`, `macos`, `windows`, or a nonempty array of these. `native` is the mobile renderer on iOS and Android; `desktop` is the Mac and Windows hosts, so one branch can address both. The component creates no layout wrapper and evaluates only the selected slot. Excluded child components do not run setup or mount. The composable returns an immutable app-owned `{ platform, isWeb, isNative, isIOS, isAndroid, isDesktop, isMacOS, isWindows }`; `platform` is `web`, `ios`, `android`, `macos` or `windows`. A mobile browser remains Web, including during Nuxt SSR/SSG. Width and touch capability do not decide the renderer.


This controls component instantiation, not module loading or tree shaking. Static imports and parent setup still execute. Isolate native-only packages, browser globals and device services in host modules. No custom `v-web`/`v-native` compiler transform is required.

## Animate filtered and reordered lists

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { useMavisListMotion } from '@getcortexlabs/mavis-core/vue'
const items = ref([
  { id: 1, text: 'One' },
  { id: 2, text: 'Two' },
])
const list = useMavisListMotion({ size: false, transition: { duration: 240 } })
function reverse() {
  return list.update(() => {
    items.value = [...items.value].reverse()
  })
}
</script>

<template>
  <MColumn :motionRegion="list.region" gap="md">
    <MCard v-for="item in items" :key="item.id"
      ><MText>{{ item.text }}</MText></MCard
    >
  </MColumn>
</template>
```

The mutation is synchronous. `update()` returns `{ finished: Promise<boolean>, stop() }`; false indicates interruption or no mounted host. Before mount/SSR, the data change still executes without measuring layout. The lower-level API is `region.animateLayout(change, options)` on an experimental motion region. `MRow` and `MColumn` can now own regions, as `MBox` already does.

Jolt measures and animates direct children in each renderer. Vue keys must remain unique and stable; drafts belong to item state. Options include `transition`, `size: 'scale' | false` and `enter` (fade newly added children). In the current source checkout, Jolt RC.15 also supports bounded removal exits:

```ts
const list = useMavisListMotion({
  exit: { opacity: 0, y: 16, scale: 0.96 },
  maxSnapshotPixels: 8_000_000,
  transition: { duration: 240 },
})
```

`exit` accepts `false`, `'fadeOut'` or finite `opacity`/`x`/`y`/`scale` values. Opacity must be between 0 and 1; scale must be positive. The pixel budget is an integer from 1 to 32 million; Jolt's default is 8 million. The live row is removed immediately and Jolt may animate a static, noninteractive copy. Unsupported content or insufficient budget removes immediately: Web copies exclude form controls, canvas, media, embedded documents and other unsupported content. Native apps need rebuilt RC.15 classes. Cancellation, reinsertion, reduced motion, unmount and route teardown release copies. Pending operations remain owned until they finish, including a scope disposed inside the mutation.

This API is for nonvirtualized direct children. [MVirtualList](../components/virtual-list) uses its separate keyed `listChanges` controller; do not add an `animateLayout` owner to its recycled rows. Interactive drag reordering and `animateItems` entrance effects are separate contracts. <a href="/playground/#/checks/portable">Try keyed exits</a>. These additions ship in experimental Mavis RC.14; generated Swift exit support remains separate.

### Catalog recordings

The same keyed collection removes and restores a card, then inserts, removes, resizes and reorders neighbors in one change.

The removed card leaves the accessible collection immediately. VoiceOver on an iOS 27 simulator spoke the three surviving cards in order. On an Android emulator, TalkBack traversed the four cards in their new order after a mixed update. In the final scene, Reveal animates the note’s actual height. The following item returns to its initial position when the note closes. The iOS recording captures intermediate positions during collapse. The Android recording captures them during expansion. With `size: false`, a growing keyed row keeps its leading edges while a neighboring row moves to its new position.

**Chromium**

<video controls playsinline preload="none" aria-label="Chromium" src="/media/list-exits-web-en.mp4" style="width:100%;max-width:640px;border-radius:16px"></video>

**iOS Simulator**

<video controls playsinline preload="none" aria-label="iOS Simulator" src="/media/list-exits-ios-en.mp4" style="width:100%;max-width:640px;border-radius:16px"></video>

**Android emulator**

<video controls playsinline preload="none" aria-label="Android emulator" src="/media/list-exits-android-en.mp4" style="width:100%;max-width:640px;border-radius:16px"></video>

## Link motion to a section

Declare a stable section region separately from its animated child:

```ts
import { markRaw, onBeforeUnmount } from 'vue'
import {
  createMotionRegion,
  createMotionScrollSource,
  createMotionSurface,
  whenMotionAvailable,
} from '@getcortexlabs/mavis-core/experimental'

const scroll = markRaw(createMotionScrollSource())
const section = markRaw(createMotionRegion())
const artwork = markRaw(createMotionSurface())
onBeforeUnmount(
  whenMotionAvailable([scroll, section, artwork], () => {
    const link = artwork.scrollSection(
      scroll,
      section,
      { y: [0, -60], opacity: [0.3, 1] },
      {
        start: ['start', 'end'],
        end: ['end', 'start'],
      },
    )
    return () => link.dispose()
  }),
)
```

Bind `scroll` to `MScreen.motionScroll` with `scroll`, `section` to `MBox.motionRegion`, and `artwork` to a child `MCard.motionSurface`. Each point pairs a section edge with a viewport edge: `start`, `center` or `end`. Defaults run from the section's top reaching the viewport's bottom to its bottom reaching the viewport's top.

The adapters track layout changes and delegate numeric playback to Jolt. Reachable offsets are clipped to the scroll container; a section without a traversable range settles at the final frame. The contract is vertical, with CSS pixels on Web and DIPs natively. Keep the section itself geometrically stable; animate a separate child. Call `link.refresh()` after layout changes that do not emit observed size/content events. Disposal of the surface, section or scroll source releases observers and playback. Numeric `scrollLinked(..., { range })` remains available.

The current checkout also accepts `execution: 'auto' | 'scheduler'` for section motion. `scheduler` forces Jolt's JavaScript path on both renderers; `auto` selects the supported backend. A property taken over by a later application animation stays taken over when section geometry changes. <a href="/playground/#/checks/scroll-execution">Compare automatic execution and fallback</a>.

The section is a `MotionRegion`, not an element, so the same shared code runs on both renderers: Web measures it from the DOM, NativeScript from its layout in DIPs. Several links can read one `MScreen` source at once, for example a section-linked artwork and a page-wide progress bar; each resolves after attachment, remeasures when content above it or the section itself changes size, and releases its observers with the surface, section, source or route. Both renderers follow vertical scrolling only, and a sticky or transformed section is not a stable anchor. <a href="/playground/#/checks/scroll-keyboard">Open the scroll and keyboard check</a>.

### Catalog recordings

Forward and reverse scrolling drive two cards. One uses the automatically selected backend and the other uses the scheduler.

**Chromium**

<video controls playsinline preload="none" aria-label="Chromium" src="/media/section-scroll-web-en.mp4" style="width:100%;max-width:640px;border-radius:16px"></video>

**iOS Simulator**

<video controls playsinline preload="none" aria-label="iOS Simulator" src="/media/section-scroll-ios-en.mp4" style="width:100%;max-width:640px;border-radius:16px"></video>

**Android emulator**

<video controls playsinline preload="none" aria-label="Android emulator" src="/media/section-scroll-android-en.mp4" style="width:100%;max-width:640px;border-radius:16px"></video>

## Declare navigation transitions once

Share a policy in application code:

```ts
import { defineNavigationTransition } from '@getcortexlabs/mavis-core'
export const pageTransition = defineNavigationTransition({ name: 'slide', duration: 220 })
```

Vue + Vite imports `createMavisNavigation` from `@getcortexlabs/mavis-web`; NativeScript imports the same function name from `@getcortexlabs/mavis/vue`:

```ts
const navigation = createMavisNavigation(router, { transition: pageTransition })
app.use(createMavis({ navigation }))
```

In a Nuxt plugin, use `createNuxtMavisNavigation(nuxtApp, { transition: pageTransition })` from the Web package. It coordinates async page readiness with Nuxt's `page:finish` hook. The Web adapter installs router hooks per app; Mavis services dispose them on unmount. Manually owned instances expose `dispose()`.

Policies are `fade`, `slide` or `none`, with duration in milliseconds. NativeScript delegates transitions, cancellation, interactive back and accessibility focus to vue-router-ns. Web observes confirmed navigation, preserves guard failures and browser history, focuses the new heading, and restores connected or keyed prior focus on back. Use a stable `id` or `data-mavis-focus-key` for a trigger that remounts. An explicit `focus()` callback can select another destination. Deliberate focus changes are respected.

These are platform transitions, not a promise of identical pixels or a replacement history stack. Keep native route-level presentation and device gestures in the native router. Test cancellations, redirects, rapid navigation and focus in the routers and hosts used by the application.

### Web route motion and touch back

**Unreleased.** Create the adapter in the motion region's setup to use its reduced motion policy and current theme. Outside a region it follows the system. Jolt fades or slides the live page even in a browser without View Transitions. The default durations come from `motion.enterDuration` and `motion.exitDuration` (back), with `motion.ease`. A slide starts two `motion.enterOffset` units away in CSS pixels. An explicit duration in milliseconds overrides both timings. A second navigation picks up the displayed position. With `none`, zero duration or reduced motion, the router still updates history and focus.

```ts
const navigation = createMavisNavigation(router, {
  transition: { name: 'slide' },
  outlet: () => document.getElementById('pages'),
  edgeSwipe: { edgeWidth: 28 },
})
```

Put `<RouterView />` or `<NuxtPage />` inside a stable wrapper with `id="pages"`. Reserve its opacity and transform for navigation. An explicit outlet avoids a document snapshot. Otherwise the adapter looks for `[data-mavis-route]`, then `main`, then `#app`. Supporting browsers can keep the previous snapshot while the new page becomes ready. Nuxt accepts the same options and waits for `page:finish`. The server never reads the outlet. The router owns scroll restoration, including browser back and forward. Call `dispose()` when removing a manually created adapter.

Touch back is off by default. Use `edgeSwipe: true` for the first 32 CSS pixels at the left edge. Apply `touch-action: pan-y pinch-zoom` to the touch area **inside** the nearest scroller, including an `MScreen`, before the contact starts. Leave horizontal scrollers outside that area. Add `data-mavis-no-swipe` to exclude a nested control. Text entry, buttons and links retain their interactions. Browser tabs on iOS keep the system gesture. The opt-in applies in standalone mode.

A short drag returns to rest. A completed one calls `router.back()` once. A guard refusal or error restores the page. The default requires a previous Vue Router entry. For custom history supply `edgeSwipe: { canGoBack: () => hasPreviousPage() }`. Keep an accessible Back button. Shared-element returns keep their own host.

**Chromium with emulated touch, in English.** The evening page follows a short drag, returns after a guard refuses Back, then leaves after the guard is cleared. The recording covers the browser running on a Mac.

<video controls playsinline preload="none" aria-label="Route transitions and touch back in Chromium" src="/media/route-swipe-chromium-en.mp4" style="width:100%;max-width:390px;border-radius:16px"></video>

In the horizontal scroll check the native and scheduler positions also agreed in RTL. At the leading boundary the iOS simulator reported −24 DIP while the Android emulator reported 0. The numeric mapping held its first value on both platforms. A fixed-row native list uses Jolt’s vertical producer. [List API and recordings](../components/virtual-list#linking-scroll-to-a-surface).
