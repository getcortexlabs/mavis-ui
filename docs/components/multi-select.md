---
title: MultiSelect
description: Several choices. One place.
---

# MultiSelect

Several choices. One place.

::: info Added in alpha.7
Available in Mavis `0.1.0-alpha.7`.
:::

<ComponentPreview component="multi-select" />

```vue
<m-multi-select v-model="extras" :options="options" label="Extras" :maxSelected="2" />
```

Local search in a Sheet on both renderers. Every selected value must exist in options; filtering keeps selections. Remote pagination and virtualization are outside this control. Update options and selection consistently.

| Property                                 | Type                      | Default                          | Description                                                  |
| ---------------------------------------- | ------------------------- | -------------------------------- | ------------------------------------------------------------ |
| `modelValue / v-model`                   | `readonly ChoiceValue[]`  | `[]`                             | Unique values controlled by the app.                         |
| `options`                                | `readonly ChoiceOption[]` | `required`                       | Local options with value, label and optional disabled state. |
| `label`                                  | `string`                  | `required`                       | Visible label and Sheet title.                               |
| `maxSelected`                            | `number`                  | `—`                              | Positive selection limit.                                    |
| `searchLabel / closeLabel / removeLabel` | `string`                  | `Search options / Done / Remove` | Action labels supplied by the app.                           |

A newly chosen value pops in as a chip where it lands. Removing one stays immediate in your model: the chip leaves the tree at once while a static copy shrinks and fades and its neighbours close the gap, including the last one. Values present on the first render do not animate, and reduced motion skips the arrival and the exit.

<<< @/../examples/catalog/shared/demos/MultiSelectDemo.vue

The helper below the selection can give way to an error without moving the chips in one jump. Assistive technology receives the current description as soon as the error changes.

## Desktop

On the desktop the options open in a list under the field with a search field on top, and its arrows and Return act on the list. Chosen values stay as chips under the field, each with its own remove button; see [Desktop components](../guide/desktop-components#mmultiselect).
