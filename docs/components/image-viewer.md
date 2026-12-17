---
title: ImageViewer
---

# ImageViewer

At 100% zoom, swipe horizontally to preview and request the adjacent photo. At higher zoom, drag to pan. A downward drag at rest still dismisses the viewer. Keep the image key in `v-model` so a rejected request returns to the previous photo. Web loads shared layout and zoom on first open.

::: info Added in RC.11.1
Included in Mavis 0.1.0-rc.11.1 for Vue + Vite, Nuxt and NativeScript iOS/Android. Keep core and renderers on the same version.
:::

<ComponentPreview component="image-viewer" :height="850" />

```vue
<MImageViewer v-model="photo" v-model:open="open" :images="images" label="Postcards" />
```

| Prop                                                                                            | Type                     | Contract                                                                                               |
| ----------------------------------------------------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------ |
| `images`                                                                                        | `readonly ViewerImage[]` | Required. Unique `key`, full `src`, descriptive `alt`; optional `thumbnail`, `caption`, `aspectRatio`. |
| `modelValue / open`                                                                             | `ChoiceValue / boolean`  | Controlled selection and presentation. Removed selection falls back to the first image.                |
| `maxZoom / disabled`                                                                            | `number / boolean`       | `4 / false`. Zoom range starts at 1.                                                                   |
| `closeLabel / previousLabel / nextLabel / zoomInLabel / zoomOutLabel / resetLabel / errorLabel` | `string`                 | Localizable controls and failure message.                                                              |

Open a thumbnail to follow it into the viewer. Jolt shared layout connects the two presentations; its zoom controller owns pinch, pan, double tap and vertical dismissal. Buttons provide zoom/reset/navigation without requiring a gesture. At zoom greater than 1, closing first returns to the resting scale. Rapid selection, interrupted closing and unloading release the previous controller.

Web uses a modal dialog with Escape, contained Tab navigation and return focus. At base scale, arrow keys on the image area change photos. While zoomed, Jolt uses arrows to pan and Escape first resets the zoom; another Escape closes. +/− zoom and 0 resets. Native uses the `MScreen` layer host and handles Android back. Keep the viewer inside an `MScreen` on NativeScript. Images must fit in one page/window for the connected transition; Jolt safely falls back when the source is unavailable, clipped or cannot be captured. The standalone viewer returns to its own thumbnail grid.

`update:modelValue`, `update:open`, `close` and `error` let the app own state and respond to unavailable images. Source values never change as a side effect of zoom.

## Feel

While you drag a photo down to dismiss it, the background and the top bar fade with your finger, so the page underneath shows through; releasing early brings them back. On the Web the bottom controls fade too. Changing photos slides the next one in from the side you asked for, and zoom becomes available as soon as it rests. Under reduced motion the photo changes in place. Opening and closing still follow the thumbnail through Jolt's shared layout.

On the Web the photo area now comes after the controls in keyboard order, and Tab cycles through the controls and the photo area. Arrow keys on the photo area still change photos.

## Returning to a virtualized photo collection

<a href="/playground/#/showcase/postcards?lang=en">Postcards</a> opens a separate route from a recycled `MVirtualList` row. The application owns the collection, route guards and route commitment. When the thumbnail image emits `load`, tag its labelled `MCard` link and the detail `MBox` containing the zoomable `MImage` with the same `sharedTag`. The detail frame has a fixed height while its image decodes. Matching two containers lets NativeScript capture both ends of the transition. The link is the return target for keyboard focus, VoiceOver and TalkBack. Set `zoom` above 1 and pass `returnEntry` to the detail image. At minimum scale, Jolt holds the released image in place while the application decides whether to go back. A veto returns it to the viewer. At higher scale, a vertical drag pans the photograph.

Create the entry with `gesture: 'photo'`, a stable item `key`, and a detail `region`. Implement `realize(context)` with the **current** list handle after the collection route has mounted. The handle finds the item in the current data, realizes the row, and verifies the identity and stable bounds of its tagged surface. `fallbackFocusId` identifies a focusable collection action for a deleted item or a thumbnail that misses the deadline. On NativeScript, coordinate the semantic card and fallback with the router’s `useNavigationFocus` return target so the page announcement lands on the same control. With Android touch exploration enabled, the catalogue keeps the collection accessible throughout the return. It uses the current key and skips the snapshot that would temporarily hide the page from TalkBack. The Back button exposes the same return to keyboard and assistive technology. Sending a native app to the background ends the visual entry. On resume, Back checks the guard again and restores the collection by the current key.

This example is in the repository and uses Mavis 0.1.0 with Jolt 0.1.0.

<video controls playsinline preload="metadata" style="max-width: 390px; width: 100%; border-radius: 16px" src="/media/postcard-return-web-en.mp4"></video>

Chromium. A held photo returns after a veto. Reordering changes its visible row, and deleting it returns focus to the collection action.

<video controls playsinline preload="metadata" style="max-width: 390px; width: 100%; border-radius: 16px" src="/media/postcard-return-ios-en.mp4"></video>

iPhone Simulator. System drags exercise veto, return to the moved photograph, and return after deletion. After returning from the Home screen, Back honors a veto and restores the moved photograph.

<video controls playsinline preload="metadata" style="max-width: 390px; width: 100%; border-radius: 16px" src="/media/postcard-return-android-en.mp4"></video>

Android emulator. System touches pull the photo, return to its current row, and reopen the collection after removal. The final sequence returns from Home, exercises a veto and restores the moved photograph.

<<< @/../examples/catalog/shared/demos/ImageViewerDemo.vue

## Desktop

On the Mac and on Windows the viewer opens in a layer above the screen, keeps the keyboard inside it and gives it back to the picture that opened it. `+`, `-` and `0` zoom, the arrow keys turn the page or move a zoomed picture, and a drag does the same with the pointer. See [Desktop components](../guide/desktop-components#mimageviewer).
