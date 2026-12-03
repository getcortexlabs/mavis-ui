---
title: TransferList
---

# TransferList

::: info Included in RC.12
Available in Mavis 0.1.0-rc.12 for Vue + Vite, Nuxt and NativeScript. Keep the Mavis packages at the same version.
:::

<ComponentPreview component="transfer-list" :height="1100" />

```vue
<MTransferList v-model="selectedIds" :options="options" label="Expedition kit" />
```

| Prop                                                                                 | Type                    | Default      | Contract                                                     |
| ------------------------------------------------------------------------------------ | ----------------------- | ------------ | ------------------------------------------------------------ |
| `options`                                                                            | readonly ChoiceOption[] | required     | Unique value, label and optional disabled.                   |
| `modelValue`                                                                         | readonly ChoiceValue[]  | []           | Selected identities; application owns acceptance of changes. |
| `animated / disabled`                                                                | boolean                 | true / false | Jolt list layout and input availability.                     |
| `availableLabel / selectedLabel / searchLabel / addLabel / removeLabel / emptyLabel` | string                  | English      | Panel names, filtering and movement actions.                 |

Checkboxes work with Tab/Space; movement has explicit buttons, so no dragging is required. Filtering preserves checked items: the action transfers all checked, enabled items on that side, including those hidden by the filter. Disabled items cannot move. Unknown selected ids are preserved for application-owned asynchronous catalogs. Both lists become columns below 620px/DIP.

When options move, the list they left closes the gap and they arrive in the other list one after another, while that list's count gives a small bump. Options already on screen and the move buttons never move under the pointer. Jolt cannot copy a checkbox, so a moved option does not leave behind a fading copy. `:animated="false"` and reduced motion keep every change and drop the movement.

<<< @/../examples/catalog/shared/demos/TransferListDemo.vue

On Web, iOS and Android, an option transferred between the two lists can travel from its old position to the new one. A change to the controlled value uses the same transition as the transfer buttons. Set `:animated="false"` for an immediate transfer.

## Desktop

The lists sit side by side when the window has room and stack when it narrows. A transferred option travels from its previous position to its destination in either layout. Set `animated` to false for immediate moves. See [Desktop components](../guide/desktop-components#mtransferlist).
