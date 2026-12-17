---
title: VirtualList
---

# VirtualList

**Available in Mavis RC.25.** With `rowHeight="auto"`, changing one height updates a prefix sum index in logarithmic time. Inserting or reordering rows still rebuilds the index. On the Web, scrolling inside the same window reuses the rendered slots and keeps the focused editor by key. Use stable identifiers.

**Large Vue lists.** For immutable collections, keep rows in a `shallowRef` and replace the array on each change. The list validates keys when data changes. Updating just the label skips the scan. With `ref`, reactive edits to a key also invalidate the sequence. Use stable, unique keys.

A row can be reused when it leaves the viewport. Android can retain an empty container after Vue releases its editor. Store drafts in page state by `itemKey` and read the same record when the row returns. On iOS, the visible key takes precedence over pending height adjustments when rows above it are removed from a measured list. This contract covers direct Vue components. SDUI templates remain out of scope.

::: info Alpha.10
Available in Mavis alpha.11 for Vue Web and NativeScript. Keep core and renderer versions aligned.
:::

<ComponentPreview component="virtual-list" :height="800" />

```vue
<MVirtualList
  :items="items"
  itemKey="id"
  :rowHeight="72"
  :height="360"
  label="Collections"
><template #default="{ item }">…</template></MVirtualList>
```

| Property             | Type                                      | Default               | Description                                                      |
| -------------------- | ----------------------------------------- | --------------------- | ---------------------------------------------------------------- |
| `items`              | `readonly T[]`                            | `required`            | Collection owned by the app.                                     |
| `itemKey`            | `keyof T / (item: T) => string or number` | `id`                  | Unique stable identity; index keys are unsuitable for reorder.   |
| `rowHeight`          | `number / 'auto'`                         | `required`            | Fixed positive row height in CSS px / DIP, or `auto` to measure. |
| `estimatedRowHeight` | `number`                                  | —                     | Height assumed for a row not measured yet. Required with `auto`. |
| `height`             | `number`                                  | `required`            | Finite scroll viewport height.                                   |
| `overscan`           | `number`                                  | `3`                   | Extra Web rows; native owns recycling buffers.                   |
| `initialIndex`       | `number`                                  | `0`                   | Initial scroll destination.                                      |
| `animated`           | `boolean`                                 | `true`                | Animate keyed data changes on Web/NativeScript.                  |
| `label / emptyLabel` | `string`                                  | `required / No items` | List name and empty fallback.                                    |

A vertical, fixed-row-height collection. Web renders only the viewport plus overscan; NativeScript uses its recycled ListView. The typed default slot receives `{ item, index, itemKey }`; `empty` replaces the empty fallback. `scrollToIndex(index)` scrolls through a public handle and rejects an invalid index. `scrollToKey(key, { align })` brings a row to the `start` (default), `center` or `end` of the viewport and returns `false`, without scrolling, when no item has that key. Use immutable array replacement or reactive items. Duplicate/missing keys fail early, and numeric/string keys stay distinct. Insertions, removals, sorting and filtering preserve the first visible key and its offset inside the row on Web and NativeScript. If that key is removed, the nearest surviving index becomes the anchor; the result is clamped to the scrollable range.

Keep drafts, selection and loading state in the item or an external store keyed by identity. Cell-local state is not retained after unmount; native cells reset their keyed child when reused. Web keeps a focused row mounted while scrolling and returns focus to the list if that item is removed. Arbitrary native editor focus across offscreen recycling is not promised. With a fixed `rowHeight`, choose a height that fits the actual text and accessibility font size, or [measure the rows](#rows-of-different-heights). Paging, drag reorder and automatic scroll restoration across route unmounts are outside this contract. Give the list its own bounded viewport; avoid placing it inside another vertical scroller. SSR renders the same bounded initial window and hydrates its initial scroll position.

### Keyed changes with Jolt

The upcoming release uses Jolt RC.15 `listChanges` for data changes. Retained visible rows move into their new positions, newly inserted visible items enter, and removed visible items can leave through bounded, noninteractive presentation copies. Rows entering the viewport through ordinary scrolling do not replay an entrance. `MVirtualList` owns this work: do not also animate its rows with `animateLayout` or another `listChanges` controller.

Use `:animated="false"` for immediate visual updates while retaining key and scroll anchoring. Reduced motion also settles immediately. Recycling clears the previous item's motion before the row is rebound; hiding/unmounting the list releases its controller and any exit copies. State that must survive remains in your keyed data or store.

For a keyed shared-photo return, call `realizeKey({ key, tag, signal })` on the mounted list. It resolves to `true` when the current row for that key has a stable tagged surface, and to `false` on removal, interruption or timeout. Both finite numeric and string item keys are supported. [Photo collection example](./image-viewer#returning-to-a-virtualized-photo-collection).

<<< @/../examples/catalog/shared/demos/VirtualListDemo.vue

## Rows of different heights

With `rowHeight="auto"` each row takes the height of its content: text that wraps, a picture whose size is known only once it loads, replies that open. Give `estimatedRowHeight` the height of a typical row; rows not measured yet count at that height, so the scroll bar can change length as you scroll. On WebKit, a jump to a measured row uses the nearest scroll position the browser can represent, including when the preceding rows have fractional heights.

```vue
<MVirtualList
  ref="list"
  :items="posts"
  itemKey="id"
  rowHeight="auto"
  :estimatedRowHeight="96"
  :height="420"
  label="Posts"
><template #default="{ item }">…</template></MVirtualList>
```

```ts
list.value?.scrollToKey(7777, { align: 'center' })
```

Only the rows in view, plus `overscan` on the Web, exist, whatever their heights. The list keeps the row you are reading where it is:

- When rows are inserted, removed, reordered or filtered above it, the first visible row keeps its key and the distance between its top and the top of the list.
- When a row above it grows or shrinks, because a picture loaded, text was edited or replies opened, the rows you see do not move.
- When the list changes width or the text size changes, every row is measured again and the first visible row stays put.
- If that row is removed, another row that was visible takes its place; if none of them is left, the next row of the previous order goes to the top, then the previous one.
- While you are scrolling, the list never writes the scroll position. New heights move the rows instead, and the position is corrected once you let go.

`scrollToKey` and `scrollToIndex` reach rows that were never on screen: the row is placed from the estimate, then placed again as it and its neighbours are measured, until you scroll.

Heights are kept by key. They are forgotten when the key leaves the list or when its item changes to another object, and all of them when the width changes. A recycled row never shows the height, drafts or motion of the key it showed before: keep drafts and open sections in your data or a store keyed by identity, as in the example below. Hiding the list, a `KeepAlive` and reduced motion work as with fixed rows.

On iOS a new width or text size can show the previous heights for one frame before the first row is put back. On Android `center` and `end` take a second frame to land once the row is measured. A measured list on iOS and Android does not accept `motionScroll`: the Web follows its scroll, native platforms need fixed rows.

<a href="/playground/#/checks/virtual-feed?lang=en">Open the ten-thousand-post example</a>.

<<< @/../examples/catalog/shared/pages/VirtualFeedCheck.vue

## Linking scroll to a surface

Pass a reference from `createMotionScrollSource()` to a fixed-row list through its `motionScroll` prop. A declared surface can follow the scrolling distance in CSS pixels on Web or DIP on native. Changing the row height or item count refreshes the bounds. On iOS and Android the fixed-row list requires Jolt’s native vertical source. Requesting the scheduler for that list throws. A scrolling `MScreen` also accepts `scrollAxis="x"` for horizontal scrolling. Use `axis: "x"` on a numeric link to that screen.

```ts
const indicator = marker.scrollLinked(listSource, { x: [0, 96] }, { range: [0, 240] })
```

<a href="/playground/#/checks/scroll-sources?lang=en">Open the scroll sources example</a>.

<figure>
<video controls playsinline preload="metadata" style="width:100%;max-width:390px" src="/media/scroll-sources-ios-en.mp4"></video>
<figcaption>iOS 26.2 simulator. The catalog jumps to row eight, returns to the start and compares two horizontal scroll indicators.</figcaption>
</figure>

<figure>
<video controls playsinline preload="metadata" style="width:100%;max-width:390px" src="/media/scroll-sources-android-en.mp4"></video>
<figcaption>Android emulator. The catalog jumps to row eight, returns to the start and compares two horizontal scroll indicators.</figcaption>
</figure>

<figure>
<video controls playsinline preload="metadata" style="width:100%;max-width:390px" src="/media/scroll-sources-web-en.mp4"></video>
<figcaption>Chromium. The catalog jumps to row eight, returns to the start and compares two horizontal scroll indicators.</figcaption>
</figure>

## Simulator and emulator checks

In the 10,000-post catalog, after the jump and scroll sequence, the iPhone 15 Pro simulator (iOS 17.5) retained eight row views and 53–54 cached heights across two runs. The Android emulator (API 36) retained six to seven row views. These counts describe this fixture and viewport. The 26 checks per platform include alignment of an unvisited row, ten consecutive prepends and preservation of a draft across recycling.

In the 10,000-post catalog, entering the list with VoiceOver on the iOS 27 simulator read the three prepended posts in order and then the previous first post. Starting on post 7777 with TalkBack on Android API 36 and swiping right reached 7778 and 7779, including the text and reply controls between them. Typing into an expanded reply on each platform and prepending more posts preserved the draft under its original key. These checks used simulator and emulator keyboards. Physical keyboard layouts and third-party IME composition are still unverified.

## Reordering a thousand rows on the Web

On the Web renderer, pass a stable `reorder` object and update your list in `onCommit`. The event contains `key`, `beforeKey` (or `null` at the end), `fromIndex` and `toIndex`. The dragged row stays mounted while other rows enter and leave the window. Keyboard and pointer input use the same logical order, including measured rows.

```vue
<MVirtualList
  :items="stops"
  itemKey="id"
  rowHeight="auto"
  :height="300"
  label="Stops"
  :reorder="sort"
>
  <template #default="{ item }">
    <span>{{ item.name }}</span>
    <button class="grip" :aria-label="item.name">↕</button>
  </template>
</MVirtualList>
```

Define `sort = { handle: ".grip", onCommit }`. Hold a handle to drag. On a keyboard, Space picks up the row, arrows or Home/End move it, and Escape cancels. The Web ref exposes `moveUp(key)`, `moveDown(key)` and `cancelReorder()`. An offscreen item can move without being mounted. <a href="/playground/#/checks/windowed-order?lang=en">Try the thousand-stop list</a>.

## Desktop

On the Mac and Windows hosts only the rows in view, plus `overscan`, exist as native views. Each row keeps its identity by key while the list scrolls, a row whose control has the keyboard stays until the focus leaves it, and `scrollToIndex` and `scrollToKey` move the native scroll view. With `rowHeight="auto"` a row takes the height Mavis's layout gives its content, and the row you are reading stays in place through changes above it and a new width, as on the Web. `animated` and `motionScroll` are accepted with no effect yet: rows are placed at once. See [Desktop components](../guide/desktop-components#mvirtuallist).

## Recordings

The same feed has 10,000 posts. Jump to a distant post, prepend rows and resize the content while watching the first visible post.

**Web**

<video controls playsinline preload="none" aria-label="Web" src="/media/virtual-feed-web-en.mp4" style="width:100%;max-width:900px"></video>

**iOS Simulator**

<video controls playsinline preload="none" aria-label="iOS Simulator" src="/media/virtual-feed-ios-en.mp4" style="width:100%;max-width:390px"></video>

**Android emulator**

<video controls playsinline preload="none" aria-label="Android emulator" src="/media/virtual-feed-android-en.mp4" style="width:100%;max-width:390px"></video>
