---
title: SearchBar
---

# SearchBar

Preview for Vue Web and NativeScript on iOS and Android.

<ComponentPreview component="search-bar" :height="660" />

```vue
<MSearchBar
  v-model="query"
  label="Find a photo"
  showCancel
  @submit="search"
  @cancel="leaveSearch"
/>
```

Type to update the controlled query. Return or the mobile Search key emits `submit(query)`. Clear requests an empty value and restores focus. Cancel blurs the editor and emits `cancel`, giving the application control of navigation and the stored query. Translate both actions with `clearLabel` and `cancelLabel`.

| Prop                       | Type      | Default                 | Description                                                                                    |
| -------------------------- | --------- | ----------------------- | ---------------------------------------------------------------------------------------------- |
| `modelValue / v-model`     | `string`  | `''`                    | Controlled query.                                                                              |
| `label`                    | `string`  | required                | Visible label and editor name.                                                                 |
| `showCancel`               | `boolean` | `false`                 | Shows the Cancel action.                                                                       |
| `searching`                | `boolean` | `false`                 | The app reports a search in progress: the search icon pulses and the Web bar sets `aria-busy`. |
| `clearLabel / cancelLabel` | `string`  | `Clear search / Cancel` | Localizable action names.                                                                      |

## Motion

The search icon takes a quick look around as the text changes and, while `searching` is set, pulses calmly until the app clears it. The Clear button pops in with the first character and shrinks away once the field is empty; Cancel arrives when `showCancel` turns on and leaves the same way. While they leave, neither acts. The editor itself never moves or resizes: it keeps focus, the caret and the typed text in place, so the field does not grow on focus. Reduced motion settles the pulse instead of repeating it.

<<< @/../examples/catalog/shared/demos/SearchBarDemo.vue

On Web and NativeScript, `searching` keeps the icon pulsing in one playback. Clearing it settles the icon while the input retains the caret and its text.

## Desktop

On the desktop Return submits the search and Escape empties a field that has text, as the search fields of the system do. While `searching` is true the system progress ring takes the place of the search icon; see [Desktop components](../guide/desktop-components#msearchbar).
