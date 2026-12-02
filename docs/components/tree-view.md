---
title: TreeView
---

# TreeView

::: info Added in alpha.11
Included in Mavis 0.1.0-alpha.11 for Vue + Vite, Nuxt and NativeScript iOS/Android. Keep core and renderers on the same version.
:::

<ComponentPreview component="tree-view" :height="850" />

```vue
<MTreeView
  v-model="selected"
  v-model:expanded="expanded"
  :nodes="nodes"
  label="Files"
  @load="loadChildren"
/>
```

| Prop                          | Type                     | Default            | Description                                                 |
| ----------------------------- | ------------------------ | ------------------ | ----------------------------------------------------------- |
| `nodes`                       | `readonly TreeNode[]`    | `required`         | key, label, disabled, children and hasChildren.             |
| `modelValue / v-model`        | `ChoiceValue or null`    | `null`             | Selected key, independent of expansion.                     |
| `expanded / v-model:expanded` | `readonly ChoiceValue[]` | `[]`               | Expanded branch keys.                                       |
| `loadingKeys`                 | `readonly ChoiceValue[]` | `[]`               | Loading branches; prevents repeated requests while waiting. |
| `disabled / emptyLabel`       | `boolean / string`       | `false / No items` | Global disabled state and empty fallback.                   |

Keys are unique across the entire tree; cycles and depth over 100 are rejected. hasChildren with absent children emits load when expanded. The application fetches children, updates nodes and controls loadingKeys; use [] for an empty result. Requests, errors and cancellation belong to the application. Web provides roving tabindex, arrow navigation, Home/End, initial-letter search and Enter/Space; expansion arrows follow the left/right tree convention. Native exposes explicit expand/select actions. MReveal/Jolt animates expansion with reduced-motion support. Cascading selection and virtualization are not part of this version.

Opening a branch grows its height while the chevron turns with a light spring. Children that appear because a branch opened or finished loading arrive one after another, a few milliseconds apart; branches open when the tree first renders stay still. A child that receives keyboard focus during its arrival settles at once, so the focus ring never travels. The selected node shows a check that pops in, and the check shrinks away when the selection moves; its room is always reserved. Under reduced motion children appear in place.

<<< @/../examples/catalog/shared/demos/TreeViewDemo.vue

## Desktop

Each row is a native button: Up and Down walk the visible rows, Right opens a branch or enters it, Left closes it or goes to the parent, Enter or Space selects, and a letter jumps to the next label that starts with it. The chevron opens a branch with the mouse and stays out of the Tab order; children are loaded through `load` as on the other renderers. See [Desktop components](../guide/desktop-components#mtreeview).
