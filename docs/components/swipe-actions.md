---
title: SwipeActions
---

# SwipeActions

::: info Added in RC.11.1
Included in Mavis 0.1.0-rc.11.1 for Vue + Vite, Nuxt and NativeScript iOS/Android. Keep core and renderers on the same version.
:::

<ComponentPreview component="swipe-actions" :height="850" />

```vue
<MSwipeActions
  v-model="side"
  label="Message"
  :start="favorites"
  :end="archive"
  @action="handleAction"
>
  <MText text="Weekend plans" />
</MSwipeActions>
```

| Prop                                   | Type                        | Contract                                                                                                 |
| -------------------------------------- | --------------------------- | -------------------------------------------------------------------------------------------------------- |
| `modelValue`                           | `'start' \| 'end' \| null`  | Open side; default `null`.                                                                               |
| `start / end`                          | `readonly SwipeAction[]`    | Actions with unique `value`, visible `label`, optional `icon`, `disabled`, `destructive`.                |
| `actionWidth / direction`              | `number / 'ltr' or 'rtl'`   | `96 / ltr`. Width per action and logical reading direction.                                              |
| `disabled / actionsLabel / closeLabel` | `boolean / string / string` | Disable input and localize controls.                                                                     |
| `gesture`                              | `MotionGesture`             | Experimental. Receives the row swipe, for [gesture relations](/guide/platform-motion#gesture-relations). |

Drag horizontally to reveal actions. Jolt follows the gesture and settles the row; release velocity contributes to choosing a side. Swiping never executes an action automatically. The Actions menu exposes every action to keyboard and assistive input. Escape and Close actions return the row to rest. Supply `direction="rtl"` to mirror logical start/end.

The `action` event supplies the selected action. The application owns archiving/deletion and undo; the component closes after an action. Place one or two short actions per side so the row remains usable on narrow screens. Keep complex horizontal controls outside the swipe surface.

While dragging, each action group grows from a faint, smaller pose as the row uncovers it. When a side opens, its actions bump one after another from the edge of the card; on NativeScript the row settles open with a light haptic. Text in the row is not selected while swiping.

## Action width

On NativeScript, a shared value connects the row position to the action buttons. Mavis suppresses a tap at the end of a drag without requesting a callback on every move. A new touch can activate an action immediately.

Each button occupies one `actionWidth` in CSS pixels on the Web or device-independent pixels on NativeScript. With the default width, one action opens the row by 96 and two actions on the same side open it by 192. Choose a larger width if your longest translated word needs more room.

In Mavis RC.25, the row position drives the scale and opacity of the actions. Each hit target keeps its width. Closed actions stay out of keyboard focus. An interrupted gesture returns to the side selected by the app. [Watch both gestures in Chromium](../guide/motion#drag-values).

<video controls playsinline preload="none" aria-label="Touch gestures reveal Star, Unstar and Archive in Chromium" src="/media/swipe-actions-web.mp4" style="width:100%;max-width:438px;border-radius:16px"></video>

Chromium with emulated touch input. Swiping right reveals Star and Unstar. Swiping left reveals Archive. Tapping the exposed buttons updates the message, and Undo archive brings it back.

<video controls playsinline preload="none" aria-label="Swiping, archiving and undoing in the iOS Simulator" src="/media/swipe-actions-ios-en.mp4" style="width:100%;max-width:360px;border-radius:16px"></video>

iOS Simulator, NativeScript catalog. System swipes reveal the two sides of the message. Taps toggle the star, archive the message and restore it.

<video controls playsinline preload="none" aria-label="Swipe actions in the Android emulator" src="/media/swipe-actions-android-en.mp4" style="width:100%;max-width:360px;border-radius:16px"></video>

Android emulator, NativeScript catalog. System swipes expose the full Star, Unstar and Archive buttons. Tapping Undo archive restores the row.

<<< @/../examples/catalog/shared/demos/SwipeActionsDemo.vue

## Desktop

On the Mac and on Windows the row is dragged sideways with the pointer to uncover its actions, and a secondary click on it shows the same actions as a menu, as the actions button does. `gesture` has no effect on desktop. See [Desktop components](../guide/desktop-components#mswipeactions).
