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

Columns stack on narrow containers and sit side by side from 760px/DIP. Drag the handle to reorder or transfer; arrow keys on that handle, the move menu and up/down buttons offer alternatives. Full columns reject incoming cards, including while filtering. External model/filter changes cancel an active drag; rejected controlled updates keep the original model. Cards are not virtualized (maximum 500 cards / 12 columns). Dragging runs on Jolt drop zones: only the handle starts it, so the rest of the card keeps its controls and touch scrolling. A gap shows where the card will land, and a card released up to 60px/DIP below a column still drops into it. A release anywhere else, Escape, scrolling, a window that loses focus or a locked board returns the card. Dragging is limited to visible drop targets: use the menu for distant columns. On Web you can pick up a card while responsive columns are moving. The card keeps its grip point through the drag and commits to the column under the pointer on release. For application-owned ancestor transforms, use the arrow keys on the handle, the menu or the move buttons. Each column title sits beside a count pill that bumps when the count changes and shakes while a card hovers a full column. The held card leans into a sideways move; a card that lands, by drag, keyboard or menu, gives a small bump; the drop gap pops open; cards added after mount arrive from above. Reduced motion or `:animated="false"` keeps all of it still. The `card` slot receives `{ card, column }`; the app owns persistence, editing and navigation.

`update:modelValue` → `KanbanCard[]`; `move` → `{ id, from, to, before }`.

<video controls playsinline preload="none" aria-label="Vue Web · Chromium · 1024 by 720 CSS pixels" src="/media/kanban-drop-web.mp4" style="width:100%;border-radius:16px"></video>

Chromium, real mouse input: a card reordered by its handle, moved to another column, refused by a column at capacity, released just below a short column, and a drag cancelled with Escape.

The source checkout requires Jolt **0.1.0-rc.18.4** for this responsive Web drag. Resizing the browser window cancels a drag already in progress. You can grab the card as soon as the resize happens, while the columns are still moving.

<video controls playsinline preload="none" aria-label="Vue Web · Chromium · 680–1440 CSS px" src="https://media.rafaelaugusto.dev/jolt/layout-drag-mavis-web.mp4" style="width:100%;border-radius:16px"></video>

Vue Web in Chromium with mouse input. The board narrows to 680 CSS pixels and widens to 1440. The pointer picks up Studio website while Making is moving, then releases it into Published.

<video controls playsinline preload="none" aria-label="macOS WebKit · real mouse input" src="https://media.rafaelaugusto.dev/jolt/mavis-grip-webkit.mp4" style="width:100%;border-radius:16px"></video>

WebKit on macOS. The orange marker shows where the mouse caught Studio website. The readout compares the grip immediately before and after Jolt admitted the drag. The pointer then moves the card into Published.

<<< @/../examples/catalog/shared/demos/KanbanDemo.vue
