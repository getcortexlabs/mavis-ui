---
title: Menu
---

# Menu

::: info Alpha.10
Available in Mavis alpha.11 for Vue Web and NativeScript. Keep core and renderer versions aligned.
:::

<ComponentPreview component="menu" :height="800" />

```vue
<MMenu
  v-model:open="open"
  label="Actions"
  triggerLabel="Actions"
  :items="actions"
  @select="onAction"
/>
```

| Property               | Type            | Default              | Description                                                                                           |
| ---------------------- | --------------- | -------------------- | ----------------------------------------------------------------------------------------------------- |
| `items`                | `MenuItem[]`    | `required`           | Actions with stable value, label, icon, disabled and destructive; or group/separator with unique key. |
| `open / v-model:open`  | `boolean`       | `false`              | Controlled visibility.                                                                                |
| `label / triggerLabel` | `string`        | `required`           | Menu name and trigger text.                                                                           |
| `placement / width`    | `Popover props` | `bottom-start / 280` | Shared anchored presentation.                                                                         |

A single-level action menu built on Popover. `select(value, item)` emits only for an enabled action, then requests closure with reason `select`. String and numeric identities stay distinct. Web supports Enter/Space, Up/Down, Home/End, single-character typeahead and Escape with return focus. Disabled actions are skipped by arrow navigation. Groups are visual headings; separators are not actions. Native uses accessible Mavis buttons in an anchored layer. No submenu, checkbox/radio action state, or async transaction ownership is implied; keep long tasks and confirmations in the application.

## Motion

The menu grows out of its trigger like Popover, and its actions arrive one after another from the trigger's side, a few pixels each, so a long menu never waits for its tail. A chosen action bumps once and the menu holds for about a seventh of a second before it closes, long enough to see what was picked. `select` still fires immediately; only `update:open` and `close` wait. Reduced motion closes at once. Focus, typeahead and arrow keys work while the actions are still arriving.

<<< @/../examples/catalog/shared/demos/MenuDemo.vue

## Desktop

MMenu opens below its trigger, or at the pointer on a secondary click, and moves with the arrow keys, Home, End and the first letters of an item; Enter chooses and Tab leaves, the same on the Mac and on Windows. Items have no shortcut field in the contract, so none is shown. See [Desktop components](../guide/desktop-components#mmenu).
