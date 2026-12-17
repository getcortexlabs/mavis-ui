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

The table receives the current page. Sorting, filtering, requests and pagination belong to the application; place MPagination in footer. Slots cell and cell:key receive item, itemKey, column, value and index; actions and empty are also available. Web uses an HTML table with headers and aria-sort. Native columns scroll horizontally and cells retain their column labels. Numeric and string identities remain distinct. Cells become editable one column at a time (see [Editing cells](#editing-cells)).

Rows keep their identity, so a new sort moves each row to its place instead of redrawing the table. The sort arrow flips with a spring when the direction changes and pops in on the column that just became the key; `aria-sort` and the button name change at once. On Web a selected row's background fades in, and the count from `selectionLabel` gives a small bump on every change. The count is plain text, not a live region: the checkboxes already report each change. Reduced motion keeps every state and drops the movement.

<<< @/../examples/catalog/shared/demos/DataTableDemo.vue

## Editing cells

Give a column an `editor` and the table a `commitCell` function. The table keeps the draft of one cell at a time, keyed by the row key and the column key; the rows stay yours. `commitCell` stores the value, updates your rows and answers with what happened.

<a href="/playground/#/showcase/orders?lang=en" target="_blank" rel="noopener">Open the editable orders screen ↗</a>

<<< @/../examples/catalog/shared/pages/Orders.vue#columns

<<< @/../examples/catalog/shared/pages/Orders.vue#commit

| Editor   | Options                                 | The draft is                               |
| -------- | --------------------------------------- | ------------------------------------------ |
| `text`   | `multiline`, `maxLength`, `placeholder` | the text, as typed                         |
| `number` | `min`, `max`, `step`, `locale`          | text read like MNumberInput; empty is null |
| `choice` | `options` (as in MSelect)               | the chosen value; choosing it commits      |

Every editor also takes `value(item)` (where the editor starts; by default the field named by the column key, not the display `value` of the column), `readonly(item)` (that row's cell stays plain text) and `validate(value, item)` (a message refuses the draft before `commitCell` is called).

`commitCell(change)` receives `item`, `itemKey`, `column`, `value`, `previous` (what the cell showed when editing began), `current` (what the row holds now) and `signal`. It returns, or resolves to:

| Result                            | The table                                                                   |
| --------------------------------- | --------------------------------------------------------------------------- |
| `{ status: 'saved' }`             | closes the editor and shows your rows; update them before you answer        |
| `{ status: 'rejected', message }` | keeps the draft in an invalid field with the message                        |
| `{ status: 'failed', message? }`  | keeps the draft, shows the message (or `failedLabel`) with Retry and Cancel |
| anything else, or a thrown error  | is a failed save, never a saved one                                         |

### Keyboard and touch

| Key or gesture        | Where                    | What it does                                                               |
| --------------------- | ------------------------ | -------------------------------------------------------------------------- |
| Enter, Space, F2, tap | an editable cell         | opens its editor                                                           |
| Enter (return key)    | a text or number field   | saves; the keyboard goes back to the cell                                  |
| Mod+Enter             | a multiline field        | saves; Enter adds a line                                                   |
| Tab, Shift+Tab        | an editor (Web, desktop) | saves, then moves to the next or previous editable cell without opening it |
| Escape                | an editor                | cancels; while a save is in flight it aborts `signal` instead              |

Keys that an input method is composing with belong to the input method: Enter and Tab during composition neither save nor move. Selection and the arrow keys inside a field are untouched. The Save and Cancel buttons beside the field are always there, for the pointer and for touch screens.

### What happens to a draft

- **One cell at a time.** Opening another cell closes an untouched editor; an editor with changes, a refused draft or a save in flight stays, and the keyboard goes back to it.
- **No duplicate saves.** While a save is in flight the field is read-only and Enter, Tab and Save do nothing.
- **Sort and filter.** The draft follows its row key, not its position. On Web the field keeps the keyboard and the selection after the row moves.
- **Outside updates.** When the value of the edited cell changes in your rows, an untouched editor follows it; a draft with changes stays and says `changedLabel: <new value>`, and `commitCell` gets both `previous` and `current` so you can decide.
- **Removed rows and columns.** If the row leaves (filter, page change, deletion) or the column loses its editor, the draft is dropped, a pending save's `signal` is aborted and its answer is ignored. The keyboard goes to the same column in the row that took its place, or to the table.
- **Cancel during a save.** `signal` aborts, and the table waits for your answer: `saved` means the write landed, so the cell shows it; anything else discards the draft. Cancelling never pretends to undo a write that was stored.
- **Unmount.** Pending saves are aborted and their answers ignored.
- Selection, sort and paging are not touched by editing. While `disabled` or `loading`, cells show their values without the edit button and an open editor cannot save.

An editable cell is a button named by its value and described by `editLabel`; its editor is named by the column and the row label (`Total, Order 1041`), reports an invalid draft and is read-only while saving (the cell is `aria-busy` on Web). A status line beside the title says `savingLabel`, `savedLabel` or the reason a save did not land (`role="status"` on Web, a polite live region on Android). Cells of columns without an editor, and every cell of a table without one, render as before.

A check pops beside a value that was saved and an alert mark shakes beside a refused draft. The field and the focused cell never move or scale, the text outcome is in place before the motion plays, and reduced motion skips it.

Editing applies to one cell at a time. Clipboard ranges, formulas and offline sync are outside its scope. On iOS and Android a hardware keyboard's Tab and Escape are not mapped; the return key saves single-line fields and the buttons do the rest.

On Web, iOS and Android, filtering or deleting a keyed row lets the remaining rows close the gap. The empty and loading states also transition when one replaces the other. Under reduced motion the table shows the new state immediately.

## Window Web rows {#window}

Add `:virtual="{ height: 430, estimatedRowHeight: 60, overscan: 3 }"` to `MDataTable`. Give the viewport a positive height in CSS pixels and use stable keys. The table starts with a 60 px estimate, measures the rows and keeps three extra rows on either side by default. The active editor and focused row can stay mounted outside the window to preserve drafts and Tab navigation.

Focus the scrolling region and press **End** once to reach the last row, even as measured heights replace estimates. **Home** returns to the first row. Inside a cell editor those keys move the caret. **Tab** and **Shift+Tab** stop at the next editable cell in the current row order and skip read-only cells.

Slot indices, accessible row positions and select-all apply to the supplied items, including those outside the window. The app still fetches and sorts the data. Paginate large collections on other platforms.

<video controls playsinline preload="none" aria-label="Web table with 10,000 rows" src="https://media.rafaelaugusto.dev/jolt/mavis-table-window-web.mp4" style="width:100%;border-radius:16px"></video>

Chromium on macOS with automated mouse and keyboard input. With 10,000 sample rows, Tab advances the editor. Scrolling to the end reveals the last row for selection.

## Desktop

On the Mac and on Windows the header stays above the rows, which scroll when the table gets less height than it needs; a sortable column is a native button, and dragging the edge of a column resizes it for the session. In a selectable table the row check boxes take Up, Down, Home and End to move between rows, and Space or Enter to select. Every row is mounted (there is no windowing), and a width set by dragging is not reported to the application. See [Desktop components](../guide/desktop-components#mdatatable).

Filtering or removing a row lets it fade while its neighbours close the gap.

An editable cell is a native button with the edit hint as its tooltip; Return, Space, F2 or a click opens a native field in its place (an `NSTextField` on the Mac, a `TextBox` on Windows; a choice opens the desktop select). Return saves a one-line field, Command-Return (Control-Enter on Windows) saves a multiline one, Tab and Shift-Tab save and move to the next or previous editable cell, and Escape cancels. The window reports Tab, Escape and the modified Return to the table before the field, so the field never sees them; keys an input method is composing with stay with it on the Mac. The rest of the contract (one cell at a time, the results, retry, cancel during a save, rows that move or leave) is the same as on Web and mobile.

## Recordings

The Orders example edits a single cell in place. Watch the editor open inside the table and the saved value return to its row.

**Web**

<video controls playsinline preload="none" aria-label="Web" src="/media/orders-edit-web-en.mp4" style="width:100%;max-width:900px"></video>

**iOS Simulator**

<video controls playsinline preload="none" aria-label="iOS Simulator" src="/media/orders-edit-ios-en.mp4" style="width:100%;max-width:390px"></video>

**Android emulator**

<video controls playsinline preload="none" aria-label="Android emulator" src="/media/orders-edit-android-en.mp4" style="width:100%;max-width:390px"></video>
