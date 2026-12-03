---
title: Masonry
---

# Masonry

::: info RC.12.1
Included in RC.12.1 for Vue + Vite, Nuxt and NativeScript.
:::

<ComponentPreview component="masonry" :height="1100" />

```vue
<MMasonry
  :items="items"
  label="Inspiration"
  :columns="3"
><template #item="{ item }"><MCard><MText :text="item.id" /></MCard></template></MMasonry>
```

| Prop                       | Type                   | Default             | Contract                                                                                   |
| -------------------------- | ---------------------- | ------------------- | ------------------------------------------------------------------------------------------ |
| `items`                    | readonly MasonryItem[] | required            | Unique stable id and optional estimatedHeight. Up to 500 items; app metadata is preserved. |
| `columns / minColumnWidth` | number                 | 4 / 220             | Maximum 1–12 columns and minimum width >=40 pixels/DIP. Uses available container width.    |
| `gap / animated`           | Spacing / boolean      | md / true           | Token or numeric spacing and Jolt layout changes.                                          |
| `label / id`               | string                 | required / optional | Accessible component name and optional stable ID.                                          |

The item slot receives { item, index, width }. Each item is measured and placed in the shortest column while preserving logical DOM/native order and stable identity. Reading and keyboard order follow the original collection. Late image/font measurements update the layout. Initial SSR uses one estimated column and is enhanced after measurement. Give images a height or aspect ratio to reduce initial movement. This is a bounded, non-virtualized collection; use MVirtualList for long feeds. Height changes, filtering, reordering and container resizing use Jolt when animated=true. Observers stop on deactivation/unmount.

`item` slot → `{ item, index, width }`.

The first time the collection is on screen, tiles rise in reading order, top to bottom, once; tiles added later arrive the same way. A tile that receives focus settles at once, and server-rendered markup starts drawn.

Motion uses Jolt and respects reduced motion. Use `:animated="false"` for static presentation.

<<< @/../examples/catalog/shared/demos/MasonryDemo.vue

On Web, iOS and Android, removing a tile lets its neighbours move into the available space. A visual copy can finish the exit after the tile has left the data. Pass `:animated="false"` to settle the grid immediately.

## Desktop

On the Mac and Windows hosts the tiles go into columns through the same `masonryLayout` helper, from the heights the tiles measure, and the columns follow the width of the window. New tiles arrive through the Jolt desktop drivers; a tile that changes place moves there at once. See [Desktop components](../guide/desktop-components#mmasonry).
