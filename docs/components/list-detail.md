---
title: ListDetail
---

# ListDetail

<ComponentPreview component="list-detail" :height="760" />

A list and the detail of its selected record. From `breakpoint` up the two sit side by side; below it one pane shows at a time, with a Back button above the detail. The same screen runs on Vue + Vite, Nuxt, NativeScript iOS/Android and the desktop hosts.

```vue
<MListDetail v-model:selected="selected" label="Inbox" :height="480">
  <template #list="{ row, select }">
    <MListItem
      v-for="message in messages"
      :key="message.id"
      v-bind="row(message.id)"
      :title="message.subject"
      interactive
      @click="select(message.id)"
    />
  </template>
  <template #detail="{ selected }"><Message :id="selected" /></template>
  <template #empty><MEmptyState title="Pick a message" /></template>
</MListDetail>
```

## API

| Prop                                          | Type                                                         | Contract                                                                                                                                              |
| --------------------------------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `selected`                                    | `string \| number \| null`                                   | `null`. The stable key of the open record, bound with `v-model:selected`. Never a position: `1` and `'1'` are different keys.                         |
| `label / listLabel / detailLabel / backLabel` | `string`                                                     | The composition's required name; `List / Detail / Back` name the panes and the Back button.                                                           |
| `layout / initialLayout / breakpoint`         | `'auto' \| 'split' \| 'stack' / 'split' \| 'stack' / number` | `auto / stack / 720`. `auto` measures the component's own box, not the window. `initialLayout` holds until that first measurement, on the server too. |
| `listWidth / height / grow`                   | `number`                                                     | `320 / — / 0`. The list's width side by side, a fixed height, or a share of the parent's height.                                                      |
| `direction`                                   | `'ltr' \| 'rtl'`                                             | `—` follows the page. Right to left puts the list on the right and turns the Back arrow around.                                                       |
| `animated`                                    | `boolean`                                                    | `true`. In a stack, Jolt slides in the pane that arrives.                                                                                             |

| Event             | Payload                           | When                                                                                        |
| ----------------- | --------------------------------- | ------------------------------------------------------------------------------------------- |
| `update:selected` | `key \| null, 'select' \| 'back'` | A row asks to open a record, or Back (button, system back, slot `back()`) asks to close it. |
| `layout`          | `'split' \| 'stack'`              | The composition changed shape.                                                              |

Slots: `list` gets `{ selected, layout, select, row }`, `detail` gets `{ selected, layout, back }` and `empty` gets `{ layout }`.

## One detail, whatever the width

The detail is one tree in both layouts. Going from side by side to one pane and back never remounts it, so a draft in an input, a request in flight, a save that is running or a dialog opened from the detail keep the same owner and finish once. The pane that is out of view stays laid out but inert: it takes no pointer, keyboard or screen reader. The list keeps its scroll position by the key of the first row in view, so it comes back where it was even after the rows reflowed at another width.

Selection is controlled. The component asks with `update:selected` and shows what `selected` says, so the parent decides what a missing or archived record looks like, what loading and failing look like, and what to do when the data changes. Spread `row(key)` on each row: it ties the row to its key for focus and scrolling, wherever the row moves in the list.

## Focus and back

- Opening a record in a stack moves the focus to the first heading of the detail (or an element marked `data-mavis-route-focus`). Side by side, the focus stays on the row.
- When the pane holding the focus hides, the focus moves to the pane that stays: the detail heading, or the Back button. It never stays in an inert pane.
- Going back returns the focus to the row of the record that was open, by key, and scrolls it into view.
- A focused editor keeps its text and selection while the layout changes.

In a stack, the Back button, the slot's `back()` and Android's back button all emit `update:selected(null, 'back')`, once per press. A dialog, sheet or popover open above the screen gets the back press first. Side by side there is no Back button and the composition does not claim the system back.

## Routes

Keep the key in the route and the composition follows the router: browser back, the Back button and a guard then agree on the record.

```vue
<script setup lang="ts">
const route = useRoute()
const router = useRouter()
const selected = computed(() => (route.params.id ? String(route.params.id) : null))
function change(key: ListDetailKey | null, reason: ListDetailReason) {
  if (key !== null) router.push(`/inbox/${key}`)
  else if (reason === 'back' && window.history.state?.back) router.back()
  else router.replace('/inbox')
}
</script>
<template>
  <MListDetail :selected="selected" label="Inbox" @update:selected="change">…</MListDetail>
</template>
```

A guard that refuses leaves the route and the detail where they were, and the detail stays usable. The detail only changes after the route has committed, so there is no transition to roll back.

## Motion

In a stack, the pane that arrives slides in from its side with a Jolt spring from the theme's `layout` motion: the detail from the inline end, the list from the inline start. A new selection, a layout change, deactivation inside `KeepAlive` or unmounting stops the motion and settles the pane. With reduced motion the pane just appears. Side by side nothing moves.

## SSR

The server renders `initialLayout`, because it cannot measure the box. With the default `stack`, a page that opens on a record renders the detail and an inert list; once the browser measures a wide box, the same detail tree moves beside the list without being created again.

## Platforms

- **Web**: the panes are `section` elements named by `listLabel` and `detailLabel`; the hidden one gets `inert`.
- **NativeScript**: the panes scroll on their own and keep a focused field above the keyboard, like MScreen. The hidden pane is not interactive and is skipped by TalkBack and VoiceOver. A stack showing a detail answers Android's back button and the router's system back.
- **Desktop**: the hidden pane is left out of the window's views and its keyboard order; Back takes the keyboard when the list hides and returns it to the row. See [Desktop components](../guide/desktop-components#what-is-here).

<<< @/../examples/catalog/shared/demos/ListDetailDemo.vue

## Recordings

The inbox keeps the same reply draft as the two panes change to a stack. In the compact layout, Back returns to the message list.

**Web**

<video controls playsinline preload="none" aria-label="Web" src="/media/list-detail-web-en.mp4" style="width:100%;max-width:900px"></video>

**iOS Simulator**

<video controls playsinline preload="none" aria-label="iOS Simulator" src="/media/list-detail-ios-en.mp4" style="width:100%;max-width:390px"></video>

**Android emulator**

<video controls playsinline preload="none" aria-label="Android emulator" src="/media/list-detail-android-en.mp4" style="width:100%;max-width:390px"></video>
