---
title: SwipeDeck
---

# SwipeDeck

::: info Included in RC.12
Available in Mavis 0.1.0-rc.12 for Vue + Vite, Nuxt and NativeScript. Keep the Mavis packages at the same version.
:::

<ComponentPreview component="swipe-deck" :height="1100" />

```vue
<MSwipeDeck
  v-model="currentId"
  :items="cards"
  label="Discover"
  :canUndo="history.length > 0"
  @decide="history.push($event)"
  @undo="undo"
/>
```

| Prop                                                 | Type                     | Default      | Contract                                                              |
| ---------------------------------------------------- | ------------------------ | ------------ | --------------------------------------------------------------------- |
| `items`                                              | readonly SwipeCard[]     | required     | Unique id, title, optional description/image.                         |
| `modelValue`                                         | string \| number \| null | null         | Current card identity. null or a missing id displays the empty state. |
| `threshold / height`                                 | number                   | 90 / 340     | Swipe decision distance and card height in px/DIP.                    |
| `animated / disabled`                                | boolean                  | true / false | Exit/return motion and input availability.                            |
| `canUndo`                                            | boolean                  | false        | Enables the undo action; the application owns history.                |
| `acceptLabel / rejectLabel / undoLabel / emptyLabel` | string                   | English      | Localized actions and empty state.                                    |

Jolt owns dragging, spring return and the rotated exit. Buttons provide the same decisions without a gesture. decide({item, decision}) emits accept/reject; update:modelValue proposes the next item. Undo only emits undo; restore the previous id in your application. Rejected updates settle the same card. The item slot receives {item, index}; keep actions outside the drag surface.

With `animated`, the card leans toward the side it is dragged to and a stamp with the accept or reject label fades in as it nears the threshold, while the cards behind rise toward the front. After a decision the next card rises into place. When the application restores the previous card after `undo`, it comes back through the side it left. On NativeScript, decisions add a haptic. `animated: false` keeps the card flat and removes the stamps.

## Releasing a card

On the Web, import `MSwipeDeck` by name and enable [`mavisWeb()`](../guide/modular). In this checkout with Jolt RC.30, both the card and its interaction graph run without the full engine. Button width animation can still load it on demand. The graph uses the current threshold and visible stack depth at mount.

The published RC.26 was built with Jolt RC.29. The default Web and NativeScript renderers share a Jolt interaction graph. It moves the card, stamps and stack together. On iOS and Android the native executor sends one release event to JavaScript for a completed drag, with no callback per frame. On the Web the graph runs in the browser. If the app opts in to [touch prediction](../guide/motion#touch-prediction) with `touchPrediction: true`, the deck keeps using the prediction-capable drag session. Native builds need a Jolt plugin that supports interaction program format 2. Rebuild the app when upgrading the plugin.

Release at or beyond `threshold`, or flick more than 12 units at over 600 units per second. The units are CSS pixels on Web and DIP on NativeScript. The deck projects the release 80 ms ahead. Right accepts and left rejects, including in a right-to-left layout. A shorter, slower drag springs back. Cancelling a drag or disabling the deck makes no decision. To pick a card without dragging, use the labeled buttons, including with the keyboard on Web.

On the Web, the first deck requests the interpreter when the card attaches. If the first contact arrives before the code, the card keeps its drag session until reattachment to avoid interrupting the gesture. That session also works if the network request fails. Server rendering and first paint keep the card content.

With prediction enabled or the interpreter still loading, the drag value drives the same maps for tilt, stamp and stack height. Release decisions use the real position and velocity. [Watch both gestures in Chromium](../guide/motion#drag-values).

<video controls playsinline preload="none" aria-label="SwipeDeck · iOS simulator" src="/media/swipe-deck-graph-ios.mp4" style="width:100%;max-width:360px;border-radius:16px"></video>

**iOS simulator** — XCTest on an iPhone 18 Pro simulator. The app refuses the first change, then a left swipe advances the deck. Reading the counters shows 166 graph frames, two releases and zero move callbacks. The first return is brief.

<video controls playsinline preload="none" aria-label="SwipeDeck · Android emulator" src="/media/swipe-deck-graph-android.mp4" style="width:100%;max-width:360px;border-radius:16px"></video>

**Android emulator** — Android 16 with system input from adb. The app refuses Keep and accepts the next change after Pass. The counters show 39 graph frames, two releases and zero move callbacks. Frame counts vary with gesture timing and host load.

<video controls playsinline preload="none" aria-label="SwipeDeck · Chromium" src="/media/swipe-deck-graph-chromium.mp4" style="width:100%;max-width:360px;border-radius:16px"></video>

**Chromium** — Playwright mouse input in the Web demo. A short drag returns to center. Dragging right chooses Keep, Undo restores the card and dragging left chooses Pass.

## Example

<<< @/../examples/catalog/shared/demos/SwipeDeckDemo.vue

## Desktop

On the desktop the card is dragged sideways with the pointer and decided past `threshold`; a secondary click on it offers the choices of the buttons as a menu. The card slides and fades out without rotating, and there is no haptic. See [Desktop components](../guide/desktop-components#mswipedeck).
