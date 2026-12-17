---
title: TreeSelect
---

# TreeSelect

::: info RC.12.1
Included in RC.12.1 for Vue + Vite, Nuxt and NativeScript.
:::

<ComponentPreview component="tree-select" :height="1100" />

```vue
<MTreeSelect
  v-model="selected"
  v-model:expanded="expanded"
  :nodes="nodes"
  multiple
  label="Disciplines"
/>
```

| Prop                             | Type                      | Default              | Contract                                                                                 |
| -------------------------------- | ------------------------- | -------------------- | ---------------------------------------------------------------------------------------- |
| `nodes`                          | readonly TreeSelectNode[] | required             | Unique id, label, optional children/disabled/selectable; up to 2000 nodes and 32 levels. |
| `modelValue / expanded`          | readonly string[]         | [] / []              | Selected IDs and expanded IDs, both controlled. Single mode accepts at most one ID.      |
| `multiple / disabled / animated` | boolean                   | false / false / true | Multiple choice, editing lock and Jolt entry fades.                                      |
| `label / id`                     | string                    | required / optional  | Accessible component name and optional stable ID.                                        |

Search reveals matching descendants with their ancestors, without changing the controlled expansion. Disabled parents disable their descendants. Selection is explicit per node, without cascading or implicit partial states. Unknown selected IDs are retained. Clearing removes only selectable, enabled IDs. Standard buttons and checkboxes support Tab, Enter and Space; Escape closes the popover and restores its trigger. All control labels are localizable. No virtualization or asynchronous tree loading is included.

`update:modelValue` → `string[]`; `update:expanded` → `string[]`.

New rows settle into their final boxes with Jolt, one after another, dropping a few pixels from the row that revealed them. Options already on screen never move, so expanding or filtering never slides another option over a clickable target. The expand control is a chevron that turns with a spring; its accessible name still says Expand or Collapse. In single mode the chosen option shows a check that pops in. Selection does not restart row motion. Use `:animated="false"` for static presentation; reduced motion shows new rows at once.

<<< @/../examples/catalog/shared/demos/TreeSelectDemo.vue

On Web, collapsing a branch can fade its outgoing rows in place. On iOS and Android, removed rows disappear immediately pending [native exit support](https://github.com/rafaelaugustos/jolt/issues/710). The remaining choices stay still during the exit so that a pointer or finger keeps the same target.

## Desktop

The tree opens below the field. Use the search field or expand a branch with the arrow keys or its button. Removed rows fade in place while the remaining controls take their new positions immediately. See [Desktop components](../guide/desktop-components#mtreeselect).
