---
title: Tour
---

# Tour

::: info Included in RC.12
Available in Mavis 0.1.0-rc.12 for Vue + Vite, Nuxt and NativeScript. Keep the Mavis packages at the same version.
:::

<ComponentPreview component="tour" :height="1100" />

```vue
<MTour v-model="step" :steps="steps" label="Getting started">
  <MTourTarget name="editor"><MInput v-model="name" label="Name" /></MTourTarget>
</MTour>
```

| Prop                                              | Type                | Default  | Contract                                                        |
| ------------------------------------------------- | ------------------- | -------- | --------------------------------------------------------------- |
| `steps`                                           | readonly TourStep[] | required | Unique id, title and description. id matches MTourTarget.name.  |
| `modelValue`                                      | string \| null      | null     | Current step id; null closes the tour.                          |
| `animated`                                        | boolean             | true     | Optional target instruction feedback, alongside Popover motion. |
| `spotlight`                                       | boolean             | false    | Dims the other targets while a step is shown.                   |
| `nextLabel / backLabel / skipLabel / finishLabel` | string              | English  | Localized navigation actions.                                   |
| `MTourTarget.name`                                | string              | required | A unique target within the enclosing tour.                      |

Wrap existing content in MTourTarget; it remains mounted throughout the tour. Targets are explicit shared components, without document selectors. The active target gets an outline, is revealed in its scroll container and owns an anchored Popover. Missing targets emit missing(id) and propose the next registered step. finish(reason) distinguishes complete, skip, missing and Popover dismissal. Closing restores prior focus where the platform permits. Web is non-modal; native Popover uses its native overlay. There is no dimmed mask with a cutout: `spotlight` only lowers the opacity of the other targets, which stay usable.

With `animated`, the outline is a ring that fades in and settles on the current target, the step title and description arrive one after the other, and dots beside the step count mark progress. Only opacity and the ring move, so a target that holds focus stays still. Reduced motion keeps the fades without travel.

### Native layout

A custom target gives its anchored content the card’s available width. The heading can wrap, and the trip-name field stays inside the card. Each screenshot pair shows Mavis on the left and Midnight on the right.

**iPhone 17 Pro simulator, iOS 26.2**

<a href="/images/tour-ios-en.png"><img alt="iPhone 17 Pro simulator, iOS 26.2 · Tour" src="/images/tour-ios-en.png" style="width:100%;max-width:600px" /></a>

<video controls playsinline preload="none" aria-label="iPhone 17 Pro simulator, iOS 26.2 · Tour" src="/media/tour-ios-en.mp4" style="width:100%;max-width:360px;border-radius:16px"></video>

**Android API 36 emulator**

<a href="/images/tour-android-en.png"><img alt="Android API 36 emulator · Tour" src="/images/tour-android-en.png" style="width:100%;max-width:600px" /></a>

<video controls playsinline preload="none" aria-label="Android API 36 emulator · Tour" src="/media/tour-android-en.mp4" style="width:100%;max-width:360px;border-radius:16px"></video>

The native probe opens the tour, advances one step and dismisses it in both themes.

<<< @/../examples/catalog/shared/demos/TourDemo.vue

## Desktop

MTour shows each step in a panel beside its MTourTarget, scrolling the target into view, and gives the keyboard back to where it was when the tour ends, the same on the Mac and on Windows. See [Desktop components](../guide/desktop-components#mtour).
