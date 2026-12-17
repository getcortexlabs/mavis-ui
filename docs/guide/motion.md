---
title: Motion
description: Shared Jolt motion, lifecycle ownership and an experimental application animation on NativeScript and Web.
---

# Motion

Button, interactive Card/ListItem and Reveal execute the same recipes through **Jolt** on NativeScript and Web. Existing shared screens keep their props and events. The RC.19 templates pin Jolt RC.19 for every renderer. Jolt's Web entries and the surface reference below remain experimental.

After updating to this checkout, reinstall dependencies and rebuild native apps. Align the optional `@rafaelaugusto/jolt-native` plugin to RC.19 if your app uses it. On the Web, a paused, hidden or stopped spring now reports zero velocity, including derived `velocity()` values; resuming preserves its stored momentum. Use `relateMotionGestures` to coordinate recognizers.

The Web package now requires Jolt as a peer. A browser-only consumer installs Vue and Jolt, without NativeScript or native SDKs. The Web renderer uses the browser entry points. Its inspector and test helpers use `/web/inspector` and `/web/testing`. Native applications must rebuild after upgrading Jolt.

## Component motion

| Phase          | Shared definition                                |
| -------------- | ------------------------------------------------ |
| Press          | Spring, 200 ms, bounce 0, theme scale multiplier |
| Release/cancel | Spring, 450 ms, bounce 0.35, multiplier 1        |
| Reveal entry   | Opacity 0 → 1, y 8 → 0, 180 ms                   |
| Reveal leave   | Opacity → 0, 120 ms                              |

`theme.motion.pressScale` defaults to `0.97`, accepts a finite number greater than 0 and at most 1, and updates mounted feedback, including a held press. Timing stays fixed in Mavis. Jolt executes both springs; Mavis owns platform input and lifecycle. The Web adapter handles primary pointer, Enter/Space, cancellation, blur, scrolling and hidden documents without synthesizing clicks. Native uses NativeScript touch events. Native Switch labels also consume the press recipe. Selectable Web Chip feedback also uses this contract.

Press owns a multiplicative layer. Application scale **1.1 × press 0.96 = 1.056**; changing the base to **1.2 while held gives 1.152**, then release returns to **1.2**. Disable/loading, unload and unmount remove feedback without restoring a captured application scale. Theme refresh retargets a held press without replacing the application animation.

Reveal keeps content mounted during leave. Leaving controls leave the accessibility/focus order; Web restores the opening element if focus is inside. Native restores a remembered Mavis trigger when it is still loaded and notifies accessibility after entry. Raw native controls are not registered as Mavis triggers; without a remembered trigger Mavis does not invent a focus target. A cancelled leave cannot complete a newer entry, and component disposal cancels work and detaches observers. Reveal uses Jolt `animateSize` for intrinsic height; offsets use DIPs on native and CSS pixels on Web.

## Published component motion

The Atlas example demonstrates component motion **included in RC.12**. These changes shipped with Jolt RC.11.1 and derive timing from `theme.motion`; screens keep their controlled values and events. The eighteen new screen, creative and dashboard components are included in this release.

| Family                                            | Presentation in RC.12                                                                                           |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Carousel                                          | Finger-following horizontal drag, velocity-aware release and a spring back to the accepted slide                |
| Tabs, SegmentedControl, TabBar, NavigationRail    | Moving selection markers; rail width changes use intrinsic size animation                                       |
| Calendar, DatePicker, DateRangePicker             | Directional month changes and animated selection/range backgrounds                                              |
| DataTable, Breadcrumb, Timeline, TreeView         | Keyed layout, branch chevrons, status connectors and async child insertion                                      |
| CommandPalette, Combobox, MultiSelect, FilePicker | Result/chip/file layout changes without delaying edits or animating each typed character                        |
| Chart                                             | Bars, lines and points interpolate by series/category identity; data and accessible selections remain canonical |
| Popover, Menu, Tooltip, Dialog, Toast             | Jolt entry/exit with cancellation and immediate focus/accessibility state changes                               |
| RangeSlider, Rating, Progress                     | Active-handle halos, star feedback and a continuous determinate fill                                            |
| Input, NumberInput, forms                         | Feedback on helper/error copy and error-list layout; editors and caret are never animated                       |
| Image, Avatar, Badge, Alert, EmptyState           | Image reveal and restrained feedback on noninteractive content or illustration                                  |
| Grid, Stack                                       | Responsive layout motion and the same explicit `motionRegion` hook as other layout primitives                   |

VirtualList keeps work bounded to realized rows. Web animates data reordering in the current window, without playing entry effects while scrolling. NativeScript owns cell reuse; loaded logical items receive short data-change feedback, and a recycled item starts at rest. This does **not** emulate a complete native list diff or animate offscreen rows.

Existing Button/Card/ListItem press, choice paint, Sheet and Reveal already use Jolt. They retain those mechanisms. Link, Separator, Span, ThemeProvider and Platform need no ambient animation. The Web pulse skeleton and indeterminate progress remain CSS; their reduced-motion and hidden-document rules still apply. No second animation scheduler was introduced.

[Explore the Atlas composition](../showcase/atlas).

## Reduced motion

Native follows Jolt configuration (`user` by default); Web follows `prefers-reduced-motion`. Mavis does not change global native settings. Both settle spatial motion at its destination, including a preference change during playback; opacity may continue fading. A held press therefore retains its final multiplier, immediately. This replaces the previous Web CSS behavior that removed the multiplier entirely. Returning to normal motion does not replay completed motion; the next interaction uses its normal timing.

## One application animation

`createMotionSurface()` from `@getcortexlabs/mavis-core/experimental` declares one surface. Pass it to `MButton` or `MCard` through `motionSurface`. The button explicitly binds its visual root after mount/load. The application never reads `$el`, children, DOM elements or native views.

```vue
<script setup lang="ts">
import { markRaw } from 'vue'
import { createMotionSurface } from '@getcortexlabs/mavis-core/experimental'
import { animateStudioSurface } from './studio-motion'

const surface = markRaw(createMotionSurface())
const run = () => animateStudioSurface(surface)
</script>

<template>
  <m-button :motionSurface="surface" @click="run">Move me</m-button>
</template>
```

The same definition and trigger function run on both platforms:

<<< @/../examples/catalog/shared/studio-motion.ts

`available` is false before mount/load and after unload/unmount. Calling `animate` or `set` then throws a setup error. Each binding is a generation: replacement cancels old playback with `finished: false`; old handles cannot mutate the replacement. Later calls use the new binding. A completed animation resolves `true`; stop, supersession or removal resolves `false`, once, without rejecting for ordinary cancellation. Keep the reference out of deep reactive conversion (`markRaw` in this example). Declare one reference per component.

On the Web, a surface's other methods, such as values, drag and effects, come from [Web motion features](./modular#web-motion-features). `createMavis()` installs all of them; an application installed with `createMavisServices` passes the ones its own surfaces call.

The experimental subset supports numeric 2D transforms and opacity, numeric keyframes, finite tween/spring timing, `set`, `stop` and `finished`. It does not expose platform objects, arbitrary CSS, layouts, portal surfaces or a stable public animation API. Use this reference for concurrent application motion. Direct transform/opacity writes or CSS animations on a Jolt-owned Web surface violate its ownership contract. A static 2D transform before playback is a baseline; independent CSS `scale`/`translate`/`rotate`, active CSS transitions and `!important` motion properties are unsupported. Leave visual room for scale beyond the layout box.

<a href="/playground/#/checks/motion">Open the shared check screen</a>. “Animate and hold” sets base 1.1, waits one second and starts the same application function; hold the main button during it. The screen also demonstrates theme changes, disable, repeated Reveal and removal during playback.

Declared Button/Card surfaces observe their border-box geometry through Jolt. Responsive size, label/loading text and delayed font metrics keep the pivot centered without remounting, resetting application channels or restarting their clocks. `surface.refresh()` explicitly accepts a supported geometry change; native views retain their fractional pivot through layout. Disposal removes the observer with the presentation. External class/transform ownership changes still require releasing the surface.

## Continuous values and drag

Alpha.4 introduced `motionValue`, `springValue`, `bind` and one-axis `drag` to the same surface, on **Button and Card**. Use **Jolt 0.1.0-rc.30** on both Web and NativeScript. Reinstall dependencies and rebuild native applications after upgrading from alpha.3.

```ts
const surface = markRaw(createMotionSurface())
let target: MotionValue | undefined
const unsubscribe = surface.onAvailable(() => {
  target = surface.motionValue(1)
  const scale = surface.springValue(target, { stiffness: 160, damping: 18 })
  surface.bind({ scale })
  return () => {
    target = undefined
  }
})
// An application event, not a frame loop:
const enlarge = () => target?.set(1.08)
onBeforeUnmount(unsubscribe)
```

Import `MotionValue` from `@getcortexlabs/mavis-core/experimental`, and `markRaw`/`onBeforeUnmount` from your Vue integration. Bind this reference with `<m-card :motionSurface="surface">`. The recipe runs after mount/load and again after a retained native page loads. Its synchronous resources are disposed when the subscription ends or the presentation unloads. Handles created later also belong to the current presentation. Before availability, resource creation throws.

| Handle   | Supported operations                                                                                    |
| -------- | ------------------------------------------------------------------------------------------------------- |
| Input    | `to(...)`, `get()`, `set(number)`, `disposed`, `dispose()`                                              |
| Follower | `to(...)`, `get()`, `getVelocity()`, `moving`, `paused`, `pause()`, `resume()`, `disposed`, `dispose()` |
| Binding  | `disposed`, `dispose()`                                                                                 |
| Drag     | `x`, `y`, `dragging`, `pause()`, `resume()`, `cancel()`, `disposed`, `dispose()`                        |

Spring options are `stiffness`, `damping`, `mass`, `initial`, `restDelta` and `restSpeed`. Translation uses CSS pixels or native DIPs; rotation uses degrees, scale is a multiplier and opacity is unitless. Velocity is in source units per second. Pause retains the follower's position/velocity; resume follows the newest input. Disposing an input disposes its followers and bindings. Disposal is idempotent; other operations on a disposed handle throw, including a saved setter. An old generation cannot affect a new mount.

Each surface owns its Jolt context on Web. Its values, bindings and press use that **same context**; no module-global document or application runtime is shared. Values cannot be bound to another component or used across generations. In the current source checkout, a follower accepts any live numeric input from its own surface, including another follower or a mapping. Numeric `.to(input, output, { clamp })` accepts 2–1024 matching finite stops, strictly increasing or decreasing inputs, clamped by default. Derived values are readonly, can be chained up to 32 levels, and dispose with their inputs. Function mappings, cross-surface sharing and per-frame subscriptions remain outside this portable subset. Jolt owns evaluation, spring solving, foreground/background and reduced-motion behavior.

### Combined values with Jolt RC.16

Experimental RC.14 adds `add`, `sub`, `mul`, `div`, `min`, `max`, `clamp`, `abs`, `sin`, `cos`, `velocity` and `getVelocity` to numeric handles on Web and NativeScript.

```ts
const stop = surface.use((motion) => {
  const horizontal = motion.motionValue(0)
  const adjustment = motion.motionValue(12)
  const destination = horizontal.add(adjustment).clamp(-120, 120)
  const position = motion.springValue(destination, { stiffness: 180, damping: 24 })
  motion.bind({ x: position, rotate: position.mul(0.06) })
  horizontal.set(70) // an application event, not a frame callback
})
```

Operands must be finite constants or live numeric values from the same surface/presentation. Disposing an output keeps its borrowed inputs alive; disposing an input also disposes its dependent graphs and bindings. `sin`/`cos` take radians. Velocity uses source units per second; a velocity node's own derivative is zero, not estimated acceleration. Jolt settles division by zero and nonfinite arithmetic results to zero; Mavis rejects nonfinite constants and invalid clamp bounds before creating a graph.

On the current Web and NativeScript adapters, pausing or backgrounding a follower freezes its position. Both `follower.getVelocity()` and `follower.mul(2).velocity().get()` report zero while held. Resuming restores its momentum toward the current target. <a href="/playground/#/checks/combined-values">Try the shared combined-values example</a>.

`bind` owns base channels; press remains a separate multiplier. A later `animate`, `set` or binding on the same channel takes that channel over. A drag owns translation while input is active. Prefer separate channels for concurrent effects, as in Kinetic: drag owns `x`, one follower owns `scale` plus mapped `y`/`opacity`, and entry owns `rotate`. `drag.cancel()` freezes input/release; `pause()` also disables recognition until `resume()`. Followers share `pause`/`resume`, `stop()` (hold the current position until `resume()`), `jump()` (settle at the source's current value) and terminal disposal on native and Web. Finite playback still has `stop()`.

### Drag position {#drag-values}

In Mavis RC.25, Web and NativeScript expose `drag.x` and `drag.y` as readable values. Use `.to()`, `springValue` and `bind` for effects within the same presentation context. By default, the drag translates its surface and the coordinates report real input samples and the settled position. To follow optional prediction and the return animation continuously, supply a value for the selected axis and bind translation explicitly.

```ts
surface.use((motion) => {
  const x = motion.motionValue(0)
  const drag = motion.drag({
    axis: 'x',
    value: x,
    bounds: { left: -96, right: 96 },
    snap: { x: [-96, 0, 96] },
    onCancel: () => x.set(0),
  })
  motion.bind({ x: drag.x, rotate: drag.x.to([-96, 96], [-8, 8]) })
})
```

Reserve `onMove` for work that a mapping cannot express. It and `onRelease` receive real input in CSS pixels or DIPs even with prediction enabled. When the platform interrupts contact, `onCancel` can restore application state. Calling `cancel()` freezes the position. Disposing the drag releases its axes and their bindings and leaves the supplied value alive. The `use` scope releases its resources when the presentation ends. Respect reduced motion when adding return animations. Web gestures depend on the browser delivering input events.

<video controls playsinline preload="none" aria-label="Chromium · drag values on a row and deck" src="/media/swipe-values-chromium-en.mp4" style="width:100%;max-width:390px;border-radius:16px"></video>

**Chromium, mouse input.** The row reveals Star. The deck changes direction from Keep to Pass before release. This demonstrates the bindings. It does not measure touch prediction.

### Touch prediction {#touch-prediction}

A dragged surface is drawn one or more frames after the input that moved it, so it trails a moving finger. Jolt can draw it where the platform predicts the finger is heading instead. In Mavis this is off by default, and an application turns it on for the components whose surface follows the finger, MCarousel, MSwipeActions, MSwipeDeck and MToast, with one setting:

```ts
app.use(createMavis({ touchPrediction: true }))
// or createMavisServices({ touchPrediction: true })
```

A surface of your own can pass the same choice to its drag. `useTouchPrediction()` from `@getcortexlabs/mavis-core/vue` reads the application's setting:

```ts
const predict = useTouchPrediction()
surface.use((motion) => {
  const drag = motion.drag({ axis: 'x', predict })
  return () => drag.dispose()
})
```

Only the drawn position leads. Move and release events, release velocity, snapping and every decision a component takes on release (paging, revealing actions, accepting a card, dismissing a toast) use the real input. When no move arrives for 40 ms the surface returns to the real input. On the Web, Jolt reads `PointerEvent.getPredictedEvents()`; only Chromium fills it, so Firefox and Safari keep following the real pointer. On NativeScript, iOS uses UIKit's predicted touches and Android 6.0 and later use `MotionEventPredictor`, which the application adds to `App_Resources/Android/app.gradle` before turning the setting on, because Jolt's drag throws without it:

```groovy
dependencies {
  implementation 'androidx.input:input-motionprediction:1.0.1'
}
```

The setting leaves MSheet, MDialog and interactive navigation unchanged. Jolt's `bottomSheet`, Web `interactiveModal` and `interactiveNavigation` controllers lack a prediction option. Native MDialog uses a separate vertical drag that does not read this setting.

Measured in headless Chromium 156 (Playwright 1.64.1, 390 × 844 viewport, 60 Hz frames) with input injected through the DevTools protocol every 8 ms (125 Hz). Each row is the mean of three runs per mode; lag compares each frame with where the input was one frame later, when that frame can be on screen, and counts only frames where the input moves faster than 50 px/s. Overshoot is how far the surface passed the input's turning point. The carousel, swipe actions and swipe deck use touch input; the toast uses mouse input, because injected touches on it end in `pointercancel` after a few moves in both modes.

| CSS px              | Slow line, mean lag | Circle, mean lag | Circle, p95 | Zigzag, mean lag | Zigzag overshoot |
| ------------------- | ------------------: | ---------------: | ----------: | ---------------: | ---------------: |
| MCarousel, off      |                11.1 |              9.7 |        14.4 |             25.1 |                0 |
| MCarousel, on       |                 4.9 |              3.4 |         5.5 |             19.6 |             18.0 |
| MSwipeActions, off  |                11.1 |              5.5 |         7.8 |             21.0 |                0 |
| MSwipeActions, on   |                 5.9 |              1.9 |         3.0 |             27.7 |             55.5 |
| MSwipeDeck, off     |                11.2 |              9.8 |        14.9 |             24.9 |                0 |
| MSwipeDeck, on      |                 4.9 |              3.7 |         6.3 |             18.7 |             16.9 |
| MToast (mouse), off |                 6.3 |              2.8 |         4.2 |             15.5 |                0 |
| MToast (mouse), on  |                 1.8 |              0.6 |         1.3 |             12.4 |             18.4 |

The slow line runs at 300 px/s; the circle takes one second (radius 60 px, 32 px for the swipe actions and 30 px for the toast); the zigzag reverses every 84 px at 800 px/s (45 px for the swipe actions, which stop at their 96 px actions). Prediction roughly halves the lag on smooth paths, but at a sharp reversal Chromium's prediction keeps going for a frame or two and throws the surface past the finger, and after the finger stops the surface stays about 4 px ahead for three or four frames. That overshoot is visible, so no component turns prediction on by default. The injected input turns instantly and has no digitizer noise.

In a separate Chromium 156 check, the same four components each followed a 60 px zigzag at 750 px/s three times per mode. The browser supplied its own predictions. All 12 runs with prediction crossed a turning point by 18.00–34.06 px. None of the 12 controls did. MToast again used mouse input.

#### Android phone

On a physical M2103K19PG (API 36, 90 Hz), the test catalog dispatched synthetic touch events every 8 ms to its own Activity. It used Mavis 0.1.0-rc.24, Jolt 0.1.0-rc.27 and AndroidX 1.0.1. Each cell compares the same drag with prediction **off / on**. The first three columns show the mean absolute horizontal error in dp across three runs per mode. Each frame compares the view's translation with the input one display interval later while moving at least 50 dp/s horizontally. The last column shows the maximum distance past the endpoint of the slow line after stopping.

| Component     |   Slow line |      Circle |        Zigzag | Past stop |
| ------------- | ----------: | ----------: | ------------: | --------: |
| MCarousel     | 7.32 / 5.57 | 3.44 / 2.40 | 14.99 / 14.30 |   0 / 2.4 |
| MSwipeActions | 7.39 / 5.67 | 3.43 / 2.49 | 15.04 / 14.56 |   0 / 2.4 |
| MSwipeDeck    | 7.53 / 5.79 | 3.42 / 2.46 | 14.78 / 14.22 |   0 / 4.8 |
| MToast        | 7.17 / 5.74 | 3.46 / 2.42 | 15.27 / 14.12 |   0 / 4.8 |

AndroidX moved the drawn position on 264 of 360 slow line moves and 1,404 of 1,500 circle moves. No frame passed the zigzag endpoints. Only 24 of 1,080 zigzag moves received a horizontal correction, and none of the 84 fast flick moves did. All 48 matched pairs preserved move and release data, snap targets and component events. These results estimate tracking in the app. They exclude the digitizer and display pipeline. A physical iPhone still needs a hand-drawn run with UIKit predictions.

For an iPhone run, count the UIKit move events that include a prediction. One event can carry several touch samples. Check how often Jolt reads a nonzero horizontal offset separately, then inspect the displayed position at each turn and stop.

### Catalog recordings

Changing the target, pausing the spring and resuming to the same destination. The readout samples the direct and doubled velocities.

**Chromium**

<video controls playsinline preload="none" aria-label="Chromium" src="/media/combined-values-web-en.mp4" style="width:100%;max-width:640px;border-radius:16px"></video>

**iOS Simulator**

<video controls playsinline preload="none" aria-label="iOS Simulator" src="/media/combined-values-ios-en.mp4" style="width:100%;max-width:640px;border-radius:16px"></video>

**Android emulator**

<video controls playsinline preload="none" aria-label="Android emulator" src="/media/combined-values-android-en.mp4" style="width:100%;max-width:640px;border-radius:16px"></video>

### Kinetic: one shared recipe

<a href="/playground/#/showcase/kinetic">Open Kinetic</a>. Drag, snap, catch a release, retarget while pressing, then remove the card during motion. Left/Center/Right provide the same destinations without dragging. Genuine taps and keyboard activation remain available; a drag suppresses its follow-on click.

<<< @/../examples/catalog/shared/kinetic-motion.ts

The shared screen imports this function without platform objects or branches. Its Vue state changes on application events, never once per animation frame. Jolt owns each platform's input and release physics; matching destinations does not imply identical trajectories. The Web driver supports one primary pointer and an identity static transform baseline, with no transformed/zoomed ancestors, pinch or nested-scroll handoff. Size and text changes rebase the pivot without discarding these channels. Drag bounds remain application-owned and fixed for each declared drag handle.

## Continuous motion recordings

The Kinetic recordings use actual input on the same shared screen. Native probes separately validate 32 presentation/lifecycle samples per platform; those probe inputs are synthetic.

**NativeScript-Vue · iPhone 17 Pro · iOS 26.2 simulator**

<video controls playsinline preload="none" aria-label="NativeScript-Vue · iPhone 17 Pro · iOS 26.2 simulator" src="/media/kinetic-ios.mp4" style="width:100%;max-width:402px;border-radius:16px"></video>

**NativeScript-Vue · Pixel 7 · Android 16 / API 36 emulator**

<video controls playsinline preload="none" aria-label="NativeScript-Vue · Pixel 7 · Android 16 / API 36 emulator" src="/media/kinetic-android.mp4" style="width:100%;max-width:402px;border-radius:16px"></video>

**Vue Web · Chromium · 390 × 844 CSS pixels**

<video controls playsinline preload="none" aria-label="Vue Web · Chromium · 390 by 844 CSS pixels" src="/media/kinetic-web.mp4" style="width:100%;max-width:402px;border-radius:16px"></video>

## Validation and recordings

Browser tests cover composition, retarget/release continuity, keyboard/pointer input, cancellation, live reduced motion, focus, repeated Reveal and removal. Native checks read model and actual presentation scales on Android/iOS and use the same application function. They include stale handles, replacement/unload, live reduced motion and boundary continuity. These checks do not establish physical-device performance or frame-by-frame velocity equivalence.

The recordings below use actual interactions, original speed and English controls; platform labels distinguish simulator/emulator footage from a browser viewport.

**NativeScript-Vue · iPhone 17 · iOS 26.2 simulator**

<video controls playsinline preload="none" aria-label="NativeScript-Vue · iPhone 17 · iOS 26.2 simulator" src="/media/jolt-shared-ios.mp4" style="width:100%;max-width:402px;border-radius:16px"></video>

**NativeScript-Vue · Pixel 7 · Android 16 / API 36 emulator**

<video controls playsinline preload="none" aria-label="NativeScript-Vue · Pixel 7 · Android 16 / API 36 emulator" src="/media/jolt-shared-android.mp4" style="width:100%;max-width:402px;border-radius:16px"></video>

**Vue Web · Chromium 156 · 390 × 844 CSS pixels**

<video controls playsinline preload="none" aria-label="Vue Web · Chromium 156 · 390 × 844 CSS pixels" src="/media/jolt-shared-web.mp4" style="width:100%;max-width:402px;border-radius:16px"></video>

## Previous recordings

Historical captures from the previous stage, with the Web CSS fallback.

**NativeScript-Vue · iPhone 17 · iOS 26.2 simulator**

<video controls playsinline preload="none" aria-label="NativeScript-Vue · iPhone 17 · iOS 26.2 simulator" src="/media/motion-ios.mp4" style="width:100%;max-width:402px;border-radius:16px"></video>

**NativeScript-Vue · Pixel 7 · Android API 36 emulator**

<video controls playsinline preload="none" aria-label="NativeScript-Vue · Pixel 7 · Android API 36 emulator" src="/media/motion-android.mp4" style="width:100%;max-width:402px;border-radius:16px"></video>

**Vue Web · Chromium 156 · 390 × 844 CSS pixels**

<video controls playsinline preload="none" aria-label="Vue Web · Chromium 156 · 390 × 844 CSS pixels" src="/media/motion-web.mp4" style="width:100%;max-width:402px;border-radius:16px"></video>

## Screen-driven motion

`createMotionScrollSource()` declares a vertical source. Pass it to `<m-screen scroll :motionScroll="source">`, then connect a target after both references become available. `scrollLinked` creates its numeric nodes inside the target's existing Jolt context, so press and scroll share ownership without sharing values across runtimes.

```ts
const source = markRaw(createMotionScrollSource())
const surface = markRaw(createMotionSurface())
const release = source.onAvailable(() =>
  surface.onAvailable(() => {
    const link = surface.scrollLinked(
      source,
      {
        y: [0, 80],
        scale: [1, 0.9],
        opacity: [1, 0.35],
      },
      { range: [0, 240], execution: 'auto' },
    )
    return () => link.dispose()
  }),
)
onBeforeUnmount(release)
```

Offsets are bounded vertical CSS pixels on Web and DIPs on native, excluding elastic overscroll. Ranges increase from a nonnegative start; numeric frames interpolate linearly at evenly spaced stops. The link belongs to **both** the current Screen and target generations. Removing/replacing either disposes it; `scroll=false` makes the source unavailable. Retained native pages reconnect on load; Web KeepAlive deactivation releases its sources and surfaces. No DOM/native node enters shared code.

`link.refresh()` re-reads that connection; `source.refresh()` refreshes every active connection. Screen viewport, immediate content layout, text and font changes refresh automatically. Call refresh explicitly for deep overflow changes that do not resize the observed content, such as absolutely positioned descendants. A later application animation/set/binding takes over only its channels. Reduced motion holds active spatial channels at their final frame while opacity continues following scroll.

On Web, `execution: 'auto'` selects ScrollTimeline when Jolt and the browser can compose the effect there. An active press or another running channel can temporarily select the shared scheduler; `execution: 'scheduler'` forces that fallback. In the current checkout, NativeScript uses RC.15's compiled scroll source when available and reports its JavaScript fallback as `scheduler`; the same option can force that fallback. Rebuild native apps after upgrading Jolt. `link.execution` reports `scroll-timeline`, `scheduler`, `native` or `released`; reading it on demand does not subscribe to values or downgrade the effect. Geometry refresh retains the source and releases replaced mappings. Neither path adds a Mavis frame scheduler, and backend selection alone is not evidence of a performance gain. <a href="/playground/#/checks/scroll-execution">Compare both execution paths</a>.

[Field Guide](../showcase/field-guide) uses the same recipe on Web, iOS and Android. It includes responsive geometry, delayed text/type changes, partial interruption, source/target removal and a short-content case. Horizontal/reversed/RTL normalization, ViewTimeline, pinning, nested-scroll handoff and general-purpose scroll APIs are outside this experiment.

<<< @/../examples/catalog/shared/field-motion.ts

[Motion regions](./motion-regions) describes child scopes, pointer input, entrances and shared identities in Mavis alpha.5, using Jolt RC.7.

## Motion belongs to the theme

`theme.motion` defines `pressScale` (0.97), `pressDuration` (200 ms), `releaseDuration` (450 ms), `releaseBounce` (0.35), `enterDuration` (180 ms), `exitDuration` (120 ms), `enterOffset` (8 layout units), and `ease` (`easeOut`). Durations/offset must be finite and nonnegative; bounce is between 0 and 1; easing accepts `linear`, `easeIn`, `easeOut`, `easeInOut`.

```ts
import { defineTheme, motionRecipe, pressMotion } from '@getcortexlabs/mavis-core'
const calm = defineTheme({ name: 'calm', motion: { enterDuration: 260, enterOffset: 12 } })
const enter = motionRecipe(calm, 'enter') // keyframes + transition
const press = pressMotion(calm.motion)
```

Pass the entrance recipe to your motion surface's animation. Button/Card press and Reveal height use the same theme settings in both renderers. Reduced-motion policy remains with Jolt. The theme describes timing and movement; it does not add a second animation engine.

## Colour and decoration

In alpha.7, Checkbox/Radio paint through a Jolt surface; Web Switch animates its track/thumb. Native Switch retains the system control and state tints while Jolt follows its themed background. `Switch.color` is a thumb tint, not Jolt’s text channel. The recipe follows theme durations, reduced motion and cleanup. Forced colours remain system-owned on Web.

The experimental contract accepts `value.to([0, 1], ["#EFB8CF", "#ADC1FF"])` for `backgroundColor`, `borderColor` and `color` (supported text surfaces only). Portable colours use six- or eight-digit hex; named CSS colours/variables are outside this contract. `borderRadius` and `borderWidth` accept numeric mappings. Disposing a value also releases dependent bindings. See the [Forma recipe](../showcase/forma).

Jolt RC.9 extends native live spring paint to border colour and width, and text colour on supported plain-text surfaces, alongside background and radius. Target and ownership restrictions still apply; see [Jolt native paint support](https://jolt.rafaelaugusto.dev/guide/live-springs#extended-live-paint). Rebuild native apps after upgrading. Mavis delegates these channels to Jolt without a JavaScript spring loop.

## Adding platforms and shared platform differences

See [Add a platform](./adopt-platforms) for the RC.12 APIs: `--add-native`/`--add-web`, `MPlatform`, list layout motion, section-relative scroll and navigation transitions.

## Repeating a motion

For a tween or spring, `repeat` counts extra plays after the first. Use an integer from 0 to 1000 or `Infinity`. Set `repeatType` to `reverse` to alternate directions and `repeatDelay` to hold at the end of each pass for a number of milliseconds. The default repeats from the start. Pause, resume and stop act on the whole playback. An endless playback has no finite progress to seek. Gravity and shared navigation each run once. Gradients also accept `repeat: Infinity`. On a linear or conic gradient starting at zero, animate the angle to 360 for one turn per cycle.

```ts
const pulse = surface.animate({ opacity: [1, 0.5, 1] }, { duration: 1600, repeat: Infinity })
pulse.pause()
pulse.resume()
pulse.stop()
```

## Replacing content in place

The field journal shows helper text becoming an error, a new photograph arriving over its predecessor and a badge rolling from 9 to 10. A step that changes status retains the outgoing icon’s colour during its exit. Reduced motion settles the new state without travel. <a href="/playground/#/checks/replacements?lang=en">Open the field journal</a>.

**iOS simulator**

<video controls playsinline preload="none" aria-label="iOS simulator" src="/media/replacements-ios-en.mp4" style="width:100%;max-width:390px"></video>

**Android emulator**

<video controls playsinline preload="none" aria-label="Android emulator" src="/media/replacements-android-en.mp4" style="width:100%;max-width:390px"></video>
