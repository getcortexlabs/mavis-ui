---
title: SortableList
---

# SortableList

::: info Added in RC.11.1
Included in Mavis 0.1.0-rc.11.1 for Vue + Vite, Nuxt and NativeScript iOS/Android. Keep core and renderers on the same version.
:::

<ComponentPreview component="sortable-list" :height="850" />

```vue
<MSortableList v-model="tracks" itemKey="id" :itemLabel="(track) => track.title" label="Playlist">
  <template #default="{ item }"><MText :text="item.title" /></template>
</MSortableList>
```

| Prop                                                     | Type                                 | Contract                                            |
| -------------------------------------------------------- | ------------------------------------ | --------------------------------------------------- |
| `modelValue / itemKey`                                   | `readonly T[] / keyof T or function` | Controlled array; unique stable keys, default `id`. |
| `itemLabel`                                              | `(item: T) => string`                | Accessible row name; defaults to its key.           |
| `height / disabled`                                      | `number / boolean`                   | `360 / false`. Bounded scrolling viewport.          |
| `handleLabel / moveUpLabel / moveDownLabel / emptyLabel` | `string`                             | Localizable controls.                               |
| `orientation / direction` | `vertical / horizontal`, `ltr / rtl` | Defaults to a vertical list. Horizontal rows scroll and reorder in their declared logical order. |
| `gridColumns` | `number` | Defaults to 1. On Web, choose 2 or more equal columns in a vertical scrollport. The native renderer supports the linear layout. |
| `gesture` | `MotionGesture` | Experimental. Receives the handle long press, for [gesture relations](/guide/platform-motion#gesture-relations). |

Drag the dedicated handle. Jolt owns lifting, neighboring item placement, edge scrolling and cancellation; the app accepts the new order through `v-model`. Move buttons provide the same operation without dragging. `reorder` emits `{ key, beforeKey, fromIndex, toIndex }` after a valid move. Unknown identities and unchanged moves do not commit. The input array is never mutated.

The default slot receives `{ item, index, itemKey }`; stateful children stay keyed while moving. An `empty` slot replaces the empty message. Changing data or disabling cancels the current gesture. All rows are mounted: this is intended for editable playlists, priorities and steps, not a virtualized large dataset or cross-column Kanban.

A moved row lights up where it lands and fades back, whether it moved by drag, by the move buttons or by keyboard. Rows added after the first render glow once as they arrive, in sequence. The glow is a decorative layer behind the row's content and only changes opacity, so it also plays with reduced motion. On NativeScript a drop adds a light haptic.

### Catalog recordings

The browser drags a track in right-to-left order. The native catalog switches orientation and moves a track using the accessible move command.

**Chromium**

<video controls playsinline preload="none" aria-label="Chromium" src="/media/horizontal-sortable-web-en.mp4" style="width:100%;max-width:640px;border-radius:16px"></video>

**iOS Simulator**

<video controls playsinline preload="none" aria-label="iOS Simulator" src="/media/horizontal-sortable-ios-en.mp4" style="width:100%;max-width:640px;border-radius:16px"></video>

**Android emulator**

<video controls playsinline preload="none" aria-label="Android emulator" src="/media/horizontal-sortable-android-en.mp4" style="width:100%;max-width:640px;border-radius:16px"></video>

### Dragging across grid rows on Web

Set `:gridColumns="2"` to place mounted items in two equal columns. Jolt measures the cells in DOM order and emits the same keyed move as the linear layout. The move buttons and keyboard keep that order. Changing the layout during a drag cancels the move. Native grid reordering requires a CollectionView-backed source.

Chromium shows a held track moving to the second row and returning to the start by keyboard.

<video controls playsinline preload="none" aria-label="Chromium" src="/media/sortable-grid-web-en.mp4" style="width:100%;max-width:640px;border-radius:16px"></video>

<<< @/../examples/catalog/shared/demos/SortableListDemo.vue

On Web, iOS and Android, removing a keyed item animates its exit. If a removed row held focus, the list tries to hand focus to a surviving neighbour. Reordering an existing item keeps its identity.

## Desktop

The handle of each item is dragged with the pointer or takes the arrow keys, and the move buttons do the same; `gridColumns` lays the items out in a grid. `direction: 'rtl'` does not mirror the list on desktop yet, and `gesture` has no effect. See [Desktop components](../guide/desktop-components#msortablelist).

Rows slide to their new positions after a reorder and fade when removed.
