---
title: Sheet
description: 'Sheet in Mavis UI. Present content and actions in a layer above the screen, with native gestures on NativeScript and a modal dialog on the Web.'
---

# Sheet

The automatic Web controller uses the Jolt 0.1.0 core on first open. See the [cost report](../guide/component-costs) for the initial and deferred JavaScript.

`m-sheet` · Content and actions in a layer above the screen.

<ComponentPreview component="sheet" :height="440" />

## Usage

```vue
<m-button @click="open = true">Filters</m-button>
<m-sheet v-model:open="open" title="Filters" @close="last = $event">
  <m-text>Choose what to show.</m-text>
  <m-button @click="open = false">Apply</m-button>
</m-sheet>
```

Values and handlers in this snippet belong to your component. The full example below includes their setup.

## Web loading {#sheet-loading}

**In Mavis RC.25**, the default `MSheet` loads its motion controller on first open. The dialog receives focus and accepts keyboard input during loading. If loading takes over 120 ms, the panel appears at the bottom and the controller takes over in place. If the network fails, it remains static and the enabled dismissal controls still work. Closing or unmounting cancels pending activation. Keep the automatic entry for gesture relations, reduced motion and mixed browser capabilities.

On a known host with native scrolling, scroll snap and `scrollend`, the dedicated entry starts the scroll controller without downloading the gesture controller. It cannot switch execution or participate in gesture relations. Avoid it on touch WebKit where the host needs a separate backdrop. Use the default entry if you need a fallback. Controlled state, focus, units and close reasons stay the same.

```ts
import { MSheet } from '@getcortexlabs/mavis-web/scroll-sheet'
```

## API

| Prop                 | Type            | Default           | Purpose                                                                                                                                            |
| -------------------- | --------------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `open`               | boolean         | `false`           | Presents or dismisses the sheet. Bind it with `v-model:open`.                                                                                      |
| `title`              | string          | —                 | Heading and accessible name. Without it, `accessibilityLabel` is required.                                                                         |
| `accessibilityLabel` | string          | —                 | Required when the title is absent or blank; does not add a visible heading.                                                                        |
| `dismissible`        | boolean         | `true`            | Allows the scrim, Escape, the back gesture, a swipe down and the close button.                                                                     |
| `fullscreen`         | boolean         | `false`           | Fills the usable height instead of fitting the content.                                                                                            |
| `closeLabel`         | string          | `Close`           | Accessible name of the close button.                                                                                                               |
| `padding`            | token \| number | `lg`              | Inner spacing of the panel.                                                                                                                        |
| `gap`, `align`       | Column props    | `none`, `stretch` | Apply to the content column.                                                                                                                       |
| `gesture`            | `MotionGesture` | —                 | Experimental. A slot from `createMotionGesture()` that receives the sheet drag, for [gesture relations](/guide/platform-motion#gesture-relations). |

| Event         | Payload                                                              | When                                                                               |
| ------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `update:open` | boolean                                                              | The sheet asks to open or close.                                                   |
| `close`       | `button` \| `backdrop` \| `escape` \| `back` \| `swipe` \| `program` | Every close request, with its reason. `program` means the app set `open` to false. |

The sheet is controlled: a dismissal emits `update:open` with `false` and `close` with its reason, and the panel leaves when `open` changes. Content mounts when the sheet opens and is removed after it settles closed. A sheet without `title` or `accessibilityLabel` throws a RangeError. `dismissible` and `fullscreen` are read when the sheet opens.

## Snap points

```vue
<MSheet
  v-model:open="open"
  v-model:snap="height"
  :snap-points="['40%', 'content', '100%']"
  title="Filters"
  expand-label="Expand"
  collapse-label="Collapse"
  :format-snap="(value) => (value === 'content' ? 'Fit content' : String(value))"
/>
```

Initialize `height` to `'40%'`. The value is the point itself. Use positive numbers in CSS pixels or DIPs, percentages above zero through 100%, or `'content'`. Supply at least one point, with no duplicates. The controlled point must belong to the list. Without `snapPoints` the panel uses its content height or `100%` with `fullscreen`.

On the Web and NativeScript, `update:snap` requests a height when dragging or using the handle. If the parent keeps `snap` unchanged, the panel returns to the accepted value. Omit `snap` to let Jolt open at the lowest height and manage changes. Content scrolls at the highest stop. With several heights, `:dismissible="false"` keeps handle adjustments available. Use arrows, Home and End on the Web. `expandLabel` and `collapseLabel` describe the actions and `formatSnap` supplies the spoken value. Desktop keeps one height.

On Web and NativeScript a drag can dismiss a multi-stop sheet only if it begins at the lowest stop. With `['40%', '100%']`, a long pull from 100% stops at 40%. Release and pull again to dismiss. The order of the points in the array does not change the rule.

## Naming a sheet

A sheet always requires a name, even with `open=false`. The trimmed `title` is used first and displayed as its heading. If the title is absent or whitespace-only, the trimmed `accessibilityLabel` supplies the name without a heading. If neither contains text, rendering throws `RangeError`.

Direct imports and globally registered components require either `title` or `accessibilityLabel` in their public types. Types cannot determine whether a dynamic string is blank, so runtime validation remains active on setup/render and updates. For an asynchronously loaded title, provide a stable `accessibilityLabel` while loading or mount the Sheet conditionally with `v-if` once its name is available; merely setting `open=false` does not defer validation.

## NativeScript

The panel lives inside the page, above the Screen content, and is driven by [Jolt's bottom sheet](https://jolt.rafaelaugusto.dev/guide/bottom-sheet): a drag handle with Expand, Collapse and Dismiss accessibility actions, a spring that follows the finger, scroll handoff inside the content, a scrim, keyboard following and Android back. By default the content snaps to its own height, or to the usable height with `fullscreen`. `MSheet` needs an `MScreen` ancestor. While a sheet is presented, the Screen hides the covered content from assistive technology and VoiceOver treats the panel as modal; focus returns to the previous element after the sheet settles.

On iOS, the scrim covers the whole window and the panel's surface reaches the bottom edge. Its content stays above the home indicator and clear of the notch in landscape; the spacing follows rotation while the sheet is open. This also applies inside a scrolling Screen.

On Android 14 and later, in an app whose manifest sets `android:enableOnBackInvokedCallback="true"`, the panel follows the system back gesture before it commits: it moves toward its closed position as the finger travels and returns if the gesture is cancelled. A completed gesture and the back key both report `back`. The handle's Dismiss accessibility action reports `swipe`, like the drag it stands for. A sheet with `dismissible` set to `false` shows no preview and stays open. Apps created with `create-mavis` set the manifest flag.

Core's Frame navigation honors the cancelled back event. A router that owns the Android back press, such as vue-router-ns, asks a claimant first:

```ts
app.use(
  createMavis({
    theme: mavis,
    darkTheme: midnight,
    claimSystemBack: (claimant) => router.claimSystemBack(claimant),
  }),
)
```

Routed modals with their own stack remain a vue-router-ns feature; `MSheet` is a component inside a page.

## Web

The Web renderer keeps a modal `<dialog>` for focus containment, Escape/backdrop and restoration of the previously focused opener. Jolt moves the inner panel, including entrance, interruption and departure. With `snapPoints`, Jolt dims the backdrop as the panel rises. The default sheet keeps its CSS transition.

**Available since Mavis 0.1.0-rc.24, with Jolt 0.1.0.** In Chromium and Safari the sheet runs on [native scrolling](#native-scrolling): the browser moves the panel on its own compositor or scrolling thread, so the sheet keeps moving while the page's main thread is busy. Firefox, a sheet with a `gesture` slot and reduced motion keep Jolt's [pointer gestures](#pointer-gestures). Mavis chooses each time the sheet opens, and the dialog's `data-execution` attribute reports `scroll` or `gestures`.

Spatial playback follows live reduced motion; the backdrop's CSS transition is also removed under that preference. The browser can still force-close a non-dismissible dialog after repeated Escape presses; the bound state follows.

The handle's bar stretches sideways while it is held and springs back when released, on Web and NativeScript, so the grab is visible before the panel moves. It stays still on a non-dismissible sheet and under reduced motion. The bar is decoration: the handle's name, keyboard actions and gesture are unchanged.

### Native scrolling

The dialog becomes the scroll container while the sheet is open, and [Jolt's native scrolling](https://jolt.rafaelaugusto.dev/guide/web-native-scrolling#sheet) gives it the configured stops and a closed position when dismissible. Touch drags on the panel, wheels and trackpads move the sheet with the browser's inertia and snapping. Mouse and pen drags follow from script, because browsers do not scroll by dragging them. Calls such as opening and closing start a smooth scroll that the browser also runs off the main thread.

The sheet grows with content that arrives or resizes in its body while it is open, up to its highest position; past that the body scrolls. Content that scrolls inside the sheet scrolls first; once it reaches its top, the next gesture moves the sheet, because a browser keeps one scroller per gesture. A mouse drag on the content moves the sheet and leaves the content where it was. The browser's snap and smooth-scroll curves settle the panel, so the timing differs between browsers and from the pointer spring.

The dialog itself stops taking pointer input; the panel and the scrim keep it. Escape, the scrim, the close button, focus containment, focus return, `dismissible=false` and the close reasons behave as with pointer gestures. A drag or fling that dismisses the sheet reports `swipe` once the scroll settles.

<video controls playsinline preload="none" src="/media/sheet-native-scrolling-chromium-en.mp4" aria-label="Chromium recording of a sheet on native scrolling, with and without a blocked main thread"></video>

Headless Chromium 156 on macOS at original speed, with touch synthesized through the DevTools protocol; not a phone. A tap opens the sheet, a short drag on the handle returns to the open stop and a fling dismisses it. The page then blocks its main thread for 2 s twice: once right after the sheet starts opening, and once 60 ms into a touch fling. The script clock at the top stops during each block while the panel keeps moving; the scrim and the close reason update when the block ends. The clock and the label are drawn by the recording script.

<video controls playsinline preload="none" src="/media/sheet-native-scrolling-webkit-en.mp4" aria-label="WebKit recording of a sheet on native scrolling, with and without a blocked main thread"></video>

Headless WebKit 27.2, the engine Safari uses, on macOS at original speed, with Playwright mouse and wheel input; not a phone. A mouse drag on the handle returns to the open stop, the scrim closes the sheet and a wheel turn over the panel dismisses it. The last close starts from the close button, and the page then blocks its main thread for 2 s: the panel keeps sliding on WebKit's scrolling thread while the script clock is stopped. In this WebKit build the sheet reaches its open stop without an entrance movement. The clock and the label are drawn by the recording script.

### Pointer gestures

Firefox has no scroll-driven animations, so it keeps pointer gestures. A sheet with a `gesture` slot keeps them everywhere, because [gesture relations](/guide/platform-motion#gesture-relations) need Jolt's recognizers; its relations connect as before. Under reduced motion the sheet keeps them too, so a release jumps to its stop instead of following the browser's snapping.

Drag the handle. Position and velocity determine the next stop. A completed drag dismissal emits `swipe`. Catching a moving sheet continues from its visible position. Page scrolling pauses while the modal is open.

The panel uses a fixed top-left transform origin. Content height, window resize and visual-viewport keyboard changes cancel contact, remeasure the two destinations and retarget the current open/closed intent. Pinch zoom keeps the current geometry. This bounded policy avoids pivot rebasing; it is not nested-scroll handoff or support for transformed/zoomed ancestors. A stale completion cannot close a reopened presentation. Native geometry/gesture implementation remains independent.

### Interrupted programmatic close

An app can enable dismissal and set `open=false` in the same Vue update. Once the sheet closes, focus returns to its opener. If a document becomes hidden during departure, Mavis releases the modal immediately. If another layout takes ownership of the panel and Jolt can no longer report settlement, Mavis completes the close after a bounded wait. Setting `open=true` during that wait keeps the new presentation open and reconnects its gesture controller.

<video controls playsinline preload="none" src="/media/sheet-close-chromium-en.mp4" aria-label="Chromium keyboard demonstration of closing and reopening a controlled sheet"></video>

Chromium on macOS, using the keyboard. Confirming the instructions unlocks and closes the sheet in one update. Enter opens it again from the restored focus. During **Close and reopen**, a second layout takes ownership of the departing panel. The review resumes, stays open, and Escape returns focus to **Review instructions**.

## Desktop

MSheet opens inside the window on the Mac and on Windows, centred over a scrim, with the keyboard kept in it until it closes and then given back to the control that opened it; Escape, the scrim and the close button close it with the reasons of the contract. There are no detents: it takes the height of its content up to the window and scrolls beyond it, `fullscreen` fills the window, and `gesture` and `returnFocus` have no effect. See [Desktop components](../guide/desktop-components#msheet).

## Limits

- A native sheet caught mid-dismissal springs back open and emits `update:open` with `true`.
- On Web native scrolling, WebKit snaps a wheel scroll to the next stop in its direction, so a short wheel turn toward the closed position over the panel dismisses the sheet; Chromium returns it to the nearest stop. This was observed with Playwright's WebKit wheel events, not with a physical trackpad.
- On Web native scrolling in Playwright's WebKit 27.2, a sheet appears at its open stop without the entrance movement; Chromium scrolls it in. Closing and dismissing move in both.
- On Web native scrolling in Playwright's WebKit 27.2, resizing the window while a mouse drags the handle can leave the sheet at its closed stop and dismiss it; Chromium returns it to the open stop. WebKit on Linux, as Jolt documents, does not scroll the sheet from a wheel over the panel because the dialog stops taking pointer input; touch, keyboard and calls still move it.
- On Web native scrolling, content hands over to the sheet on the next gesture rather than within the same contact, and mouse and pen drags still run on the main thread.

## Full example

This file also runs in the NativeScript catalog and the Web preview.

<details>
<summary>View source</summary>

<<< @/../examples/catalog/shared/demos/SheetDemo.vue

</details>

## In context

[Accessible names, focus and screen-reader checks](../guide/accessibility).

[Jolt bottom sheet](https://jolt.rafaelaugusto.dev/guide/bottom-sheet) · [Jolt Web · #236](https://github.com/rafaelaugustos/jolt/issues/236)

[Watch the shared Kinetic recordings, including Sheet](../showcase/kinetic).

Mavis alpha.5 with Jolt RC.7 supports overlays inside animated cards. See [composition boundaries and the static fallback](../guide/motion-regions#sheets-inside-animated-content).

Experimental image, icon, Sheet and Dialog integrations are described in [Images and physics](../guide/platform-motion). They require Jolt RC.11 and are included in Mavis alpha.8.

## Web focus restoration

**Included in alpha.11.** `returnFocus` supplies an explicit element ID or a function `(reason: SheetCloseReason) => HTMLElement | null | undefined`. Omit it to use the captured focused element. The function runs after the native dialog closes, so Safari pointer activation does not need to focus the trigger before opening.

```vue
<m-button id="tools-trigger" @click="open = true">Tools</m-button>
<m-sheet v-model:open="open" title="Tools" return-focus="tools-trigger">
  <!-- content -->
</m-sheet>
```

The existing `close` event reports the close request; it does not mean the departure has finished. Restoration waits for the browser's native `close` event, ignores stale close events after reopening, and skips disconnected, hidden, disabled or inert destinations. It preserves focus already placed on another control. For navigation, use a getter returning null when the application will place focus, or `returnFocus=false` to skip Mavis restoration. The browser may still perform its own default restoration. This option is Web-only; native accessibility presentation is unchanged.
