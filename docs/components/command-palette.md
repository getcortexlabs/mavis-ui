---
title: CommandPalette
---

# CommandPalette

::: info Added in alpha.11
Included in Mavis 0.1.0-alpha.11 for Vue + Vite, Nuxt and NativeScript iOS/Android. Keep core and renderers on the same version.
:::

<ComponentPreview component="command-palette" :height="1000" />

```vue
<MCommandPalette v-model:open="open" :items="commands" label="Commands" @select="run" />
```

| Prop                                                                         | Type                     | Default         | Description                                                                                                |
| ---------------------------------------------------------------------------- | ------------------------ | --------------- | ---------------------------------------------------------------------------------------------------------- |
| `items`                                                                      | `readonly CommandItem[]` | required        | Commands with value, label, description, group, keywords, icon, disabled and a display-only shortcut.      |
| `open / query`                                                               | `boolean / string`       | false / local   | Controlled presentation and optionally controlled search. A local query resets on close.                   |
| `shortcut / loading / disabled`                                              | `boolean`                | false           | Opt-in Cmd/Ctrl+K on Web; loading blocks selection while the application fetches.                          |
| `label / searchLabel / placeholder / emptyLabel / loadingLabel / closeLabel` | `string`                 | see source      | Localizable title, search and state labels.                                                                |
| `returnFocus`                                                                | `SheetReturnFocus`       | captured opener | Web focus destination after closing: element ID (without `#`), callback or `false`, inherited from MSheet. |

Search ignores accents and matches all space-separated terms against labels, descriptions, groups and keywords. Arrow keys move from search to enabled actions; Home/End work inside results, Enter selects, Escape closes. The Web shortcut is opt-in, ignores editable targets, composition and other dialogs, and is released on unmount. Native uses a Sheet with search and explicit actions. The application executes commands and owns async work; selection closes the palette. Item shortcut strings are hints, not registered hotkeys.

Events: `update:open(boolean)`, `update:query(string)`, `select(ChoiceValue, CommandItem)`.

## Motion

Opening lets the results arrive in a short cascade below the search field. As the query narrows or widens the list, results that join it arrive in turn, the ones that no longer match fade out and the rest slide into place. A highlight marks the result that acts next: the one with keyboard focus, or, while you type, the first available result that Enter would run. It glides between rows as that changes. When nothing matches, a search icon pops in above the message and gives a small shake each time the query still finds nothing. The `status` message, the focus order and every accessible name change at once; a row that receives focus while it arrives settles immediately. Reduced motion skips the arrivals and settles the highlight. In forced colors the highlight becomes an outline.

<<< @/../examples/catalog/shared/demos/CommandPaletteDemo.vue

## Desktop

MCommandPalette opens inside the window with the keyboard in its search field, where the arrow keys move the highlighted command and Enter runs it; `shortcut` opens it with Command-K on the Mac and Control-K on Windows. `returnFocus` has no effect: the keyboard always returns to the control that had it. See [Desktop components](../guide/desktop-components#mcommandpalette).
