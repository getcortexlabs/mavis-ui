---
title: Jolt Web capabilities
description: Shared choreography, Web SVG and HTML composition, and the verified Jolt capability matrix.
---

# Jolt Web capabilities

These integrations are available since **Mavis 0.1.0-rc.12**. This checkout uses **Jolt 0.1.0-rc.30** ([release notes](https://github.com/rafaelaugustos/jolt/releases/tag/v0.1.0-rc.30)). They remain experimental.

RC.18 supports [combined motion values](./motion#combined-values-with-jolt-rc-15), [bounded removed-item exits](./adopt-platforms#animate-filtered-and-reordered-lists) and [keyed transitions in virtualized lists](../components/virtual-list). Native CollectionView integration is tracked in [#185](https://github.com/getcortexlabs/mavis-ui/issues/185).

See also the [visual and collection integrations](./visual-motion) and [platform motion](./platform-motion). The Web templates pin Mavis RC.27 with Jolt RC.30.

## Shared choreography

`createMotionSurface()` and `createMotionRegion()` describe application-owned motion without exposing an HTML element or NativeScript view. Declare surfaces on Button/Card and their region on Box. Run recipes after availability; a child created with `surface.use()` owns its resources and is recreated with its presentation. A removed or replaced surface invalidates the previous generation's resources.

| Capability                                            | Mavis integration                                       | Example               |
| ----------------------------------------------------- | ------------------------------------------------------- | --------------------- |
| Transforms, opacity, springs, keyframes, interruption | `surface.animate()`                                     | Atelier, Kinetic      |
| Component press layers                                | Button/Card, composed in the same Jolt context          | All interactive demos |
| Mutable values, followers, mappings, bindings         | `motionValue`, `springValue`, `.to`, `bind`             | Kinetic, Field Guide  |
| Finite scalar playback and additive layers            | `animateValue`, `stopValue({ layer })`                  | Tempo                 |
| Existing playback progress                            | `playbackProgress(handle)`                              | Tempo                 |
| Ordered/overlapping steps and factories               | `region.sequence()`                                     | Tempo                 |
| Imperative timeline with future callbacks             | `region.timeline()`                                     | Tempo                 |
| Named states and replacing targets                    | `region.states()`                                       | Tempo                 |
| Velocity/friction release and projected snap          | `surface.decay()`, optional drag release callback       | Tempo                 |
| Bounded drag/spring snap                              | `surface.drag()`, Sheet handle                          | Kinetic, Sheet        |
| Responsive geometry                                   | `surface.refresh()` and renderer observation            | Field Guide           |
| Vertical scroll values/linked motion                  | Screen motion source and `scrollLinked`                 | Field Guide           |
| Intrinsic height and width                            | Reveal; Web `animateSize(scope, …)`                     | Reveal, Afterglow     |
| Paint, layout/FLIP and declarative seekable scenes    | Web scope; catalog platform adapters                    | Afterglow             |
| Pointer input, viewport entry                         | Regions and pointer/viewport contracts                  | Afterglow             |
| Shared layout identities and replacement              | `region.sharedLayout()`                                 | Afterglow             |
| Scoped ownership, suspension, diagnostics             | `surface.use`, regions, Web scope, `region.diagnostics` | Lifecycle checks      |
| SVG stroke drawing                                    | Web `drawPath(scope, …)`                                | Connections           |

The runtime owns interpolation, scheduling, velocity and drawing. Mavis supplies component references and presentation ownership. Playback progress is animation progress, not a claim about upload or network completion.

### Values and playback

```ts
const stop = surface.use((motion) => {
  const value = motion.motionValue(0)
  const x = value.to([0, 1], [-30, 30], { clamp: false })
  motion.bind({ x })
  const travel = motion.animateValue(value, [0, 1, 0.35], { duration: 2400 })
  const progress = motion.playbackProgress(travel)
  motion.bind({ opacity: progress.to([0, 1], [0.55, 1]) })
  travel.pause()
  travel.progress = 0.5
  travel.resume()
  motion.animateValue(value, 0.15, { layer: 'accent', duration: 200 })
  // Remove this layer without changing the base trajectory:
  motion.stopValue(value, { layer: 'accent' })
})
```

Values must be mutable inputs from the same surface/presentation (including its child owners). Derived, foreign and disposed values reject before acquiring playback. Disposing a progress mapping leaves the borrowed animation alive. No Vue render loop or extra progress timer is created.

### Groups and states

```ts
const group = region.timeline([
  [card, { y: [20, 0] }, { duration: 800 }],
  [card, { rotate: [0, 3, 0] }, { duration: 900, at: '<' }],
  {
    at: 1000,
    run: () => {
      checkpoint() // application-owned side effect
      return card.animate({ scale: [1, 1.05, 1] }, { duration: 400 })
    },
  },
])
group.pause()
group.resume()
group.stop() // cancels future factories too
```

A sequence returns completion/stop. An imperative timeline adds pause/resume, including pending callbacks, and preserves independently paused children. It has no seek; use Jolt's declarative seekable timeline for scrubbing. Factories return Mavis playback, preserving the underlying Jolt clock and arrival metadata. Tuple surfaces must be mounted when the group starts; their removal stops the group.

`region.states({ card }, definitions, { transition })` follows the declared surface when its component is replaced. Missing targets can attach later. `current` means the requested state; `settled` means completed motion. Transition overrides use `{ duration: 600, targets: { card: { duration: 900 } } }`. A paused replacement joins the existing transition. The application still owns work/error/success decisions.

Decay takes explicit velocity in CSS pixels/second on Web and DIPs/second on NativeScript. `drag({ axis: 'x', onRelease(event) { ... } })` supplies Jolt's measured `velocityX`/`velocityY`. Use a spring for a known destination; use decay for velocity-driven coasting, optionally snapping to the nearest projected destination. Sheet retains its existing spring behavior.

## Web HTML and SVG

Use the experimental Web entry for application-owned markup inside a declared Mavis Box region:

```ts
import { useMavisWebMotion } from '@getcortexlabs/mavis-web/experimental'
import { drawPath } from '@rafaelaugusto/jolt/web/stroke'

useMavisWebMotion(region, (scope, element) => {
  const path = element.querySelector<SVGPathElement>('#connection')!
  const drawing = drawPath(scope, path, { progress: 0 })
  drawing.animate(1, { duration: 1200 })
})
```

The callback receives a Jolt `WebMotionScope`. Pass it first to the functions in Jolt's Web entries, such as drawing, paint, layout, intrinsic size, seekable timelines, values, groups, states, gestures and scroll, so the region owns what they start. It borrows the same runtime used by the region's component press. Use the supplied child scope for later work; do not create a second runtime over those surfaces or dispose borrowed inputs. Configuration of a standalone Jolt runtime remains an application/Jolt concern.

Setup does not execute during SSR. Initial HTML/SVG remains renderable on the server. The callback is recreated with the region and document lifecycle; unmount and KeepAlive deactivation dispose its owned work. A cleanup function or resource can be returned synchronously. Promises are not setup cleanup functions.

`drawPath` animates stroke progress for one continuous contour per target, including authored `pathLength`. It supports reversal, pause/resume, playback seek, geometry refresh, reduced motion and cleanup. It does not morph path geometry, and SVG paint is not a GPU/compositor guarantee. HTML/SVG composition is Web-specific; the shared Tempo recipe works in both renderers.

## Reduced motion by region

Components that animate on the Web read the effective preference of their region's Jolt runtime, not the system setting on their own. By default that is the system's `prefers-reduced-motion`. A region can set its own policy:

```ts
import { markRaw } from 'vue'
import { createMotionRegion } from '@getcortexlabs/mavis-core/experimental'
import { configureMavisWebMotion } from '@getcortexlabs/mavis-web/experimental'

const region = markRaw(createMotionRegion())
const release = configureMavisWebMotion(region, { reducedMotion: 'always' })
```

`always` reduces whatever the system says, `never` keeps motion, and `user` follows the system. The policy belongs to the region declared with `MBox :motionRegion`: another region keeps its own, and everything inside follows the same answer, including `MChart`, `MResizablePanels`, `MImageCompare`, `MMarquee` and the dashboard backgrounds. It returns to `user` when the region leaves the document or `release()` is called.

<video controls playsinline preload="none" aria-label="Vue Web · Chromium · two regions with different reduced-motion policies" src="/media/reduced-motion-regions-web.mp4" style="width:100%;max-width:600px;border-radius:16px"></video>

Vue Web in Chromium, at real speed. The first region always reduces: its chart and divider go straight to the new values while the second region animates, until that one is set to `always` too.

**In Mavis RC.26**, this policy also covers item arrivals, the choice confirmation in `MMenu`, results in `MCommandPalette` and the path in `MBreadcrumb`. Call `createMavisNavigation(router)` in the `setup` of a component inside the region to give route transitions the same policy. Call `navigation.dispose()` when that component unmounts. An app-level adapter created outside a region follows the system. With reduced motion, navigation still commits the route and moves focus without taking a snapshot.

<video controls playsinline preload="none" aria-label="Vue Web · Chromium · list transfers, menu and route under two motion policies" src="/media/reduced-decisions-web.mp4" style="width:100%;max-width:760px;border-radius:16px"></video>

Vue Web in Chromium at real speed. Playwright activates the controls and emulates the system preference. With `always`, the compass changes lists immediately and the menu closes as soon as an action is selected. With `never`, items travel between lists and the route slides even when the system requests reduced motion.

A change of the system setting, or of the policy, settles an update in flight at once. `never` overrides a person's system setting: keep it for motion that carries meaning and has no other form.

This is Web-only. On NativeScript the preference is Jolt's own configuration for the whole application, and components keep following it.

## Vue and Nuxt attachment

Button/Card surfaces, Box regions and Screen scroll references become available after insertion into their runtime document. Mavis uses Jolt's Vue lifecycle adapter for deferred insertion, cancellation and KeepAlive; it does not poll frames or delay by a fixed timeout. Unmount cancels pending work. The imperative Jolt runtime still requires mounted targets.

For a plain HTML entrance in a Vue/Nuxt component, use Jolt's directive factory instead of calling `viewportEnter(runtime, …)` directly inside a `mounted` directive:

```vue
<script setup lang="ts">
import { createViewportEnterDirective } from '@rafaelaugusto/jolt/web/vue'

const vEnter = createViewportEnterDirective({
  viewport: {
    keyframes: { y: [22, 0] },
    transition: { duration: 500 },
    once: true,
  },
})
</script>
<template><section v-enter>Readable server content</section></template>
```

Create the directive per component or application, including each SSR request. Use it on application-owned HTML; compose motion on Mavis surfaces through their region's borrowed runtime. SSR emits readable content without an animation owner.

## Static motion compiled at build time

Jolt 0.1.0-rc.24 adds build plugins that turn motion made only of literals into CSS. This section describes how the documentation site in this repository uses them.

Mavis components keep the Jolt runtime. Their motion reads the theme, is interrupted by the next state, measures geometry and shares its element with application surfaces, and the plugin skips packages under `node_modules`. Application HTML whose motion is all literals can use `v-motion` next to Mavis components. Register the plugin before Vue:

```ts
// vite.config.ts
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { jolt } from '@rafaelaugusto/jolt/vite'

export default defineConfig({ plugins: [jolt(), vue()] })
```

```vue
<template>
  <h1 v-motion="[{ y: [22, 0], opacity: [0, 1] }, { duration: 850, bounce: 0.08 }]">…</h1>
  <span
    v-for="(glint, index) in glints"
    :key="index"
    :style="{ '--i': index }"
    v-motion="[{ opacity: [0, 1], scale: [0.7, 1] }, { duration: 1200, stagger: 120, bounce: 0 }]"
    >{{ glint }}</span
  >
</template>
```

In VitePress, pass it as `vite: { plugins: [jolt()] }`. It runs before VitePress's own Vue plugin.

The home page of this site compiles the entrances of its heading, portrait, glints and the three board cards. They are in the server-rendered stylesheet and start with the first paint. Before, the runtime started them when the page hydrated, so the heading was already visible, disappeared and entered again. Pointer following, the board shuffle, the flower turn and the section reveals keep the runtime: they read the pointer or the layout, can be interrupted, or play once in time when a section scrolls in, where `v-motion:inview` would follow the scroll position instead.

<video controls playsinline preload="none" aria-label="Documentation home · Chromium · runtime entrance and compiled entrance" src="/media/compiled-landing-chromium-en.mp4" style="width:100%;max-width:900px;border-radius:16px"></video>

Chromium at real speed. One recording of a page with two frames: the home page built before (left) and after (right) this change, each with its JavaScript held back for 2.5 s. The recording script writes the moment each page hydrated under its frame. The frames show the heading column.

With reduced motion the site turns CSS animation off, so these elements appear in place; the runtime used to hide them and fade them in after hydration. In Chromium, Firefox and WebKit, the compiled entrances move from the first frames while JavaScript is held back, and hydration does not replay them (`test/browser/docs-compiled-motion.browser.ts`).

Measured on the production build of the home page: its initial JavaScript is unchanged, because the theme already registers every Mavis component and the Jolt runtime. The site stylesheet grows from 33.7 to 36.2 KB gzip with the curves of the four motions, and the home chunk is 64 bytes smaller. `scripts/check-modular-consumer.mjs` builds a page with Mavis services and compiled motion only: its initial chunks contain no Jolt module, and the `v-motion:inview` fallback loads only where view timelines are missing.

### Catalog, Nuxt and NativeScript

The Web catalog (`examples/catalog-web/vite.config.ts`) registers `jolt()` before `vue()`. It compiles one motion: the <a href="/playground/#/showcase/horizons?lang=en">Horizons</a> heading, which used `createViewportEnterDirective` to rise 18 px over 500 ms. The heading is application HTML at the top of the scene, its motion is all literals and nothing else animates it, so it now enters from CSS when the scene renders. In the catalog build the Horizons chunk goes from 3,586 to 3,088 bytes gzip and its stylesheet from 603 to 767 bytes gzip. Templates type-check `v-motion` through `examples/catalog-web/src/compiled-motion.d.ts`, because Jolt does not declare the directive for Vue's type checker yet.

The Nuxt fixture (`test/consumers/nuxt`) passes `jolt()` in `vite.plugins` and renders a page with an entrance, a staggered list, hover and press feedback and an in-view section next to an `MButton`, on a server route (`/compiled`) and a prerendered one (`/compiled-static`). `scripts/check-nuxt-compiled.mjs` runs both in Chromium, Firefox and WebKit:

- With Nuxt's JavaScript held back, the entrances run as CSS animations and settle, and the link already answers hover.
- Hydration keeps the served elements and does not replay or take over the entrances.
- With reduced motion, no visible element moves: the entrances fade in place.
- In-view motion follows a view timeline in Chromium and WebKit. Firefox has no view timelines, so Jolt's fallback loads, keeps the section hidden until it scrolls in and plays it once, in time.
- The Horizons heading of `/horizons-static` enters from the served CSS before hydration.

The NativeScript catalog uses `JoltWebpackPlugin` in `examples/catalog/webpack.config.js`. At build time Jolt samples five curves from the literal steps of Tempo in `examples/catalog/shared/tempo-motion.ts`. The sequence uses `y`, opacity and rotation. The timeline uses `x` and a rotation with a different duration. The iOS and Android bundles register the tables at startup.

Jolt reuses a curve when the values, transition and playback speed match the table. At half speed it resamples all five curves. With reduced motion it applies the final positions and rotations immediately and keeps the opacity transition. Scheduling, scale callbacks, the timeline checkpoint, gestures and interruption stay with the runtime.

Motion compiled at build time in this repository:

| Where                  | Motion                                                     |
| ---------------------- | ---------------------------------------------------------- |
| Documentation home     | Heading, portrait, glints and board card entrances         |
| Web catalog, Horizons  | Heading entrance                                           |
| NativeScript, Tempo    | Five sequence and timeline curves                          |
| Nuxt fixture, compiled | Entrance, stagger, hover, press and in-view (test fixture) |

Motion that stays on the runtime, and why:

| Where                                                      | Motion                                                         | Why                                                                                                                                     |
| ---------------------------------------------------------- | -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Mavis components                                           | Press, overlays, sheets, charts, tabs, lists and the rest      | They read the theme, are interrupted by the next state, measure geometry and share their element with application surfaces              |
| Shared catalog screens (Atlas, Tempo, Afterglow, Kinetic…) | Scheduling and dynamic motion on surfaces and regions          | The runtime schedules steps, reads state and handles interaction even when the build has sampled some curves                            |
| Horizons                                                   | Story entrances, progress bar and compass                      | Entrances are keyed to story identities on recycled cards; the bar and compass follow the rail's horizontal scroll, measured at runtime |
| Connections                                                | Path drawing and card colour                                   | The drawing pauses, seeks and reverses; the colour comes from the theme                                                                 |
| Gallery, Passage                                           | Glass amount, shared navigation                                | The amount is reactive; navigation is interactive and interruptible                                                                     |
| Nuxt `motion-arrival`                                      | `viewportEnter` on the arrival button                          | The element is a Button surface with its own press motion                                                                               |
| Documentation home                                         | Pointer following, board shuffle, flower turn, section reveals | They read the pointer or the layout, can be interrupted, or play once in time when a section scrolls in                                 |

<video controls playsinline preload="none" aria-label="Horizons heading · Nuxt · Chromium · runtime entrance and compiled entrance" src="/media/compiled-horizons-chromium-en.mp4" style="width:100%;max-width:900px;border-radius:16px"></video>

Chromium at real speed. One recording of a page with two frames: the Nuxt fixture's prerendered `/horizons-static` page built before (left) and after (right) this change, each with its JavaScript held back for 2.5 s; the clock at the top right counts from the start of the recording and the moment each page hydrated is written under its frame. Plays twice. Left: the heading stays still until hydration, then drops 18 px and rises. Right: it rises from the first paint, and hydration leaves it alone.

<video controls playsinline preload="none" aria-label="Horizons heading · Nuxt · WebKit · runtime entrance and compiled entrance" src="/media/compiled-horizons-webkit-en.mp4" style="width:100%;max-width:900px;border-radius:16px"></video>

The same comparison in WebKit, at real speed. The focus ring that appears at hydration is the page's existing focus handling, in both builds.

A compiled entrance plays when its element renders, so it no longer waits for the heading to scroll into view, and it plays again when the element is inserted again, as when KeepAlive restores the scene. In Playwright's WebKit, a page whose visible text is short is not painted until its scripts have run, and compiled entrances wait with it; the Nuxt fixture page carries a paragraph of text so the check measures a realistic page.

A compiled entrance does not hand its velocity to runtime motion, and compiled and runtime motion must not animate the same element.

## Keyed stories and horizontal scroll

<a href="/playground/#/showcase/horizons?lang=en">Horizons</a> demonstrates the new Web APIs through `useMavisWebMotion`. Three Card presentations are reused for six story identities. `scope.animateItems([{ key, target }], frames, { once: true })` tracks the logical keys; call `update()` after changing the rendered items. Reusing an element for another key permits a new entrance, while returning to a seen key settles without replay. `forget(key)` clears its history. Keys must be unique, and `stagger` is not supported by this per-item entrance API.

When the content changes a Card's measured dimensions, claim its application motion channel and use `scope.observeGeometry(target)`. The example observes geometry without replacing the element, losing press or rebuilding the list controller.

`scope.scrollValue(rail, { axis: 'x' })` reads CSS pixels from inline start: left in LTR, right in RTL. `scrollLinked(..., { axis: 'x', range: [0, end] })` uses the same normalized axis. Values are offsets, not percentages; the example maps the current overflow distance to progress and refreshes that mapping when the container resizes. Jolt handles browser RTL offsets and execution; Mavis does not normalize `scrollLeft` itself.

Horizontal Web composition does not change the portable Screen contract, which remains vertical. Reversed flex and vertical writing modes are outside this horizontal adapter's supported flow. NativeScript does not acquire DOM/SVG APIs through the Web entry.

The Nuxt consumer covers async page navigation with out-in transitions, SSR/SSG, repeated visits, KeepAlive and RTL. Jolt's separately reported Nuxt 4.6.3 interrupted async-page placeholder limitation remains outside this delivery; this is not a promise to repair all framework navigation races.

Jolt #338's paused native replacement was retested with the RC.8 source candidate in Android API36 and iOS26.2: both completed the requested replacement state and all 14 orchestration checks. This fixes the previously recorded native blocker; The fix shipped in RC.8 and remains included in the RC.9 registry version used by alpha.7. Tracking: Mavis #218–#221 and #224.

## Recorded examples

Tempo uses the same recipe in both renderers. Web recordings use candidate `3b8649f`; native recordings use `9043166`, including the paused-replacement fix. Native clips show the probe dispatching component actions and measuring the actual presentation on a simulator/emulator; they are not physical-device touch tests.

<p>Tempo · Chromium</p>
<video controls playsinline preload="none" aria-label="Tempo · Chromium" src="/media/orchestration-tempo-web.mp4" style="width: 100%; max-height: 600px"></video>

<p>Tempo · iOS 26.2</p>
<video controls playsinline preload="none" aria-label="Tempo · iOS 26.2" src="/media/orchestration-tempo-ios.mp4" style="width: 100%; max-height: 600px"></video>

<p>Tempo · Android API36</p>
<video controls playsinline preload="none" aria-label="Tempo · Android API36" src="/media/orchestration-tempo-android.mp4" style="width: 100%; max-height: 600px"></video>

<p>Connections · Chromium</p>
<video controls playsinline preload="none" aria-label="Connections · Chromium" src="/media/orchestration-connections-web.mp4" style="width: 100%; max-height: 600px"></video>
