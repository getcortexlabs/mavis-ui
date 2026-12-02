---
title: DataTable
---

# DataTable

::: info Added in alpha.11
Included in Mavis 0.1.0-alpha.11 for Vue + Vite, Nuxt and NativeScript iOS/Android. Keep core and renderers on the same version.
:::

<ComponentPreview component="data-table" :height="850" />

```vue
<MDataTable
  :items="rows"
  :columns="columns"
  v-model:sort="sort"
  v-model:selected="selected"
  label="Collections"
  selectable
/>
```

| Prop                                  | Type                                     | Default         | Description                                                                         |
| ------------------------------------- | ---------------------------------------- | --------------- | ----------------------------------------------------------------------------------- |
| `items / itemKey`                     | `readonly object[] / string or function` | `required / id` | Current page and stable identity.                                                   |
| `columns`                             | `readonly DataColumn[]`                  | `required`      | Key, label, width, alignment and optional value accessor.                           |
| `sort / v-model:sort`                 | `DataSort or null`                       | `null`          | Cycles ascending, descending and unsorted; the application sorts the data.          |
| `selected / v-model:selected`         | `readonly ChoiceValue[]`                 | `[]`            | Selected keys; selection on other pages is preserved.                               |
| `selectable / rowDisabled / rowLabel` | `boolean / function / function`          | `false / — / —` | Optional selection, row availability and accessible row label.                      |
| `disabled / loading`                  | `boolean`                                | `false`         | Prevent changes; loading presents a progress indicator.                             |
| `selectionLabel`                      | `(count) => string`                      | `—`             | Words for how many rows are selected, shown beside the title of a selectable table. |

The table receives the current page. Sorting, filtering, requests and pagination belong to the application; place MPagination in footer. Slots cell and cell:key receive item, itemKey, column, value and index; actions and empty are also available. Web uses an HTML table with headers and aria-sort. Native columns scroll horizontally and cells retain their column labels. Numeric and string identities remain distinct. This is not an editable grid or virtualized list: paginate large datasets.

Rows keep their identity, so a new sort moves each row to its place instead of redrawing the table. The sort arrow flips with a spring when the direction changes and pops in on the column that just became the key; `aria-sort` and the button name change at once. On Web a selected row's background fades in, and the count from `selectionLabel` gives a small bump on every change. The count is plain text, not a live region: the checkboxes already report each change. Reduced motion keeps every state and drops the movement.

<<< @/../examples/catalog/shared/demos/DataTableDemo.vue

## Desktop

On the Mac and on Windows the header stays above the rows, which scroll when the table gets less height than it needs; a sortable column is a native button, and dragging the edge of a column resizes it for the session. In a selectable table the row check boxes take Up, Down, Home and End to move between rows, and Space or Enter to select. Every row is mounted (there is no windowing), and a width set by dragging is not reported to the application. See [Desktop components](../guide/desktop-components#mdatatable).
