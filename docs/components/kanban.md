---
title: Kanban
---

# Kanban

::: info Included in RC.12
Available in Mavis 0.1.0-rc.12 for Vue + Vite, Nuxt and NativeScript. Keep the Mavis packages at the same version.
:::

<ComponentPreview component="kanban" :height="1000" />

```vue
<MKanban v-model="cards" :columns="columns" label="Studio" :query="query" />
```

| Prop | Type | Default | Contract |
| --- | --- | --- | --- |
| `columns` | readonly KanbanColumn[] | required | Unique id, title, optional positive integer limit. |
| `modelValue` | readonly KanbanCard[] | required | Unique id, column, title, optional description/disabled. Consumer metadata is preserved. |
| `query` | string | '' | Filters title/description without removing hidden cards. |
| `animated / draggable / disabled` | boolean | true / true / false | Jolt settling of a released card, drag handle and all editing. |
| `moveLabel / upLabel / downLabel / emptyLabel / fullLabel` | string | English | Localizable control and status labels. |

Columns stack on narrow containers and sit side by side from 760px/DIP. Drag the handle to reorder or transfer; arrow keys on that handle, the move menu and up/down buttons offer alternatives. Full columns reject incoming cards, including while filtering. External model/filter changes cancel an active drag; rejected controlled updates keep the original model. The board supports 12 columns and up to 500 cards unless Web windowing is enabled. Dragging runs on Jolt drop zones: only the handle starts it, so the rest of the card keeps its controls and touch scrolling. A gap shows where the card will land, and a card released up to 60px/DIP below a column still drops into it. A release anywhere else, Escape, scrolling, a window that loses focus or a locked board returns the card. Dragging is limited to visible drop targets: use the menu for distant columns. On Web you can pick up a card while responsive columns are moving. The card keeps its grip point through the drag and commits to the column under the pointer on release. For application-owned ancestor transforms, use the arrow keys on the handle, the menu or the move buttons. Each column title sits beside a count pill that bumps when the count changes and shakes while a card hovers a full column. The held card leans into a sideways move; a card that lands, by drag, keyboard or menu, gives a small bump; the drop gap pops open; cards added after mount arrive from above. Reduced motion or `:animated="false"` keeps all of it still. The `card` slot receives `{ card, column }`; the app owns persistence, editing and navigation.

`update:modelValue` → `KanbanCard[]`; `move` → `{ id, from, to, before }`.

<video controls playsinline preload="none" aria-label="Vue Web · Chromium · 1024 by 720 CSS pixels" src="/media/kanban-drop-web.mp4" style="width:100%;border-radius:16px"></video>

Chromium, real mouse input: a card reordered by its handle, moved to another column, refused by a column at capacity, released just below a short column, and a drag cancelled with Escape.

The source checkout requires Jolt **0.1.0-rc.28** for this responsive Web drag. Resizing the browser window cancels a drag already in progress. You can grab the card as soon as the resize happens, while the columns are still moving.

<video controls playsinline preload="none" aria-label="Vue Web · Chromium · 680–1440 CSS px" src="https://media.rafaelaugusto.dev/jolt/layout-drag-mavis-web.mp4" style="width:100%;border-radius:16px"></video>

Vue Web in Chromium with mouse input. The board narrows to 680 CSS pixels and widens to 1440. The pointer picks up Studio website while Making is moving, then releases it into Published.

<video controls playsinline preload="none" aria-label="macOS WebKit · real mouse input" src="https://media.rafaelaugusto.dev/jolt/mavis-grip-webkit.mp4" style="width:100%;border-radius:16px"></video>

WebKit on macOS. The orange marker shows where the mouse caught Studio website. The readout compares the grip immediately before and after Jolt admitted the drag. The pointer then moves the card into Published.

## Transfers into a scrolling column

Give a destination a fixed viewport with `{ id: "press", title: "Press", scrollHeight: 270 }`. The height is in CSS pixels on Web and DIPs on native. Hold a card over the upper or lower edge of that column to scroll it. The insertion marker follows the newly revealed rows. The application still owns the arrays, card limits and filtering. An accepted release emits one `update:modelValue` and one `move` with the destination key and its following card. Replacing the model, removing the column or cancelling the contact clears the preview.

<video controls playsinline preload="none" aria-label="iPhone 17 Pro simulator, iOS 26.2" src="/media/kanban-transfer-ios-en.mp4" style="width:100%;max-height:600px;border-radius:16px"></video>

iPhone 17 Pro simulator, iOS 26.2. An XCTest touch holds the cover at the edge while the destination scrolls. Releasing places it before page 8.

<video controls playsinline preload="none" aria-label="Android API 36 emulator" src="/media/kanban-transfer-android-en.mp4" style="width:100%;max-height:600px;border-radius:16px"></video>

Android API 36 emulator. Android touchscreen events hold the cover in place while later pages enter the viewport. The final counters show one model update and one move.

<video controls playsinline preload="none" aria-label="Chromium with automated mouse input" src="/media/kanban-transfer-web-en.mp4" style="width:100%;max-height:600px;border-radius:16px"></video>

Chromium with automated mouse input. The dot follows the actual pointer. The destination scrolls beneath the held cover and the release commits before page 7.

<<< @/../examples/catalog/shared/demos/KanbanDemo.vue

On Web, iOS and Android, the surrounding cards move into place when a gap opens, a card changes columns or the app replaces the board data. Keep card IDs stable across updates. A menu move uses the same lane animation as a drag, and reduced motion places the cards immediately.

## Window each Web column {#window}

Add `:virtual="{ height: 430, estimatedRowHeight: 156, overscan: 3 }"` to `MKanban`. Each column scrolls independently. A column's `scrollHeight` overrides `height`. Heights use CSS pixels. The estimate excludes the gap between cards and gives way to the measured height. `overscan` adds extra cards on either side of the window. Keep card IDs stable.

Filtering, counts and limits still use the full model. Scroll the destination before dragging. The insertion position accounts for unmounted cards. The arrow keys reveal the keyboard destination. Other platforms retain the 500-card limit.

<video controls playsinline preload="none" aria-label="Web board with 2,000 cards" src="https://media.rafaelaugusto.dev/jolt/mavis-kanban-window-web.mp4" style="width:100%;border-radius:16px"></video>

Chromium on macOS with automated mouse and keyboard input. With 2,000 sample cards, the pointer scrolls a column and transfers a card. A filter then narrows the board.

## Desktop

Drag a card or use its move menu or arrow keys. Cards in each affected column slide into place when a gap opens, a move lands or the application changes the order. Setting `animated` to false or enabling reduced motion places them immediately. Full columns refuse a drop. See [Desktop components](../guide/desktop-components#mkanban).
