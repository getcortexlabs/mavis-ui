---
title: ResizablePanels
---

# ResizablePanels

On Web and NativeScript, the divider uses Jolt and accepts a `gesture` slot. Release velocity helps it settle near a configured snap point.

::: info Added in RC.11.1
Included in Mavis 0.1.0-rc.11.1 for Vue + Vite, Nuxt and NativeScript iOS/Android. Keep core and renderers on the same version.
:::

<ComponentPreview component="resizable-panels" :height="850" />

```vue
<MResizablePanels v-model="split" label="Notebook layout" collapsible>
  <template #primary><Notes /></template>
  <template #secondary><Editor /></template>
</MResizablePanels>
```

| Prop                                                          | Type                                          | Contract                                                          |
| ------------------------------------------------------------- | --------------------------------------------- | ----------------------------------------------------------------- |
| `modelValue / min / max`                                      | `number`                                      | First panel percentage: `40 / 20 / 80`.                           |
| `orientation / direction`                                     | `'horizontal' or 'vertical' / 'ltr' or 'rtl'` | `horizontal / ltr`.                                               |
| `height / step / snap`                                        | `number / number / readonly number[]`         | `360 / 2 / [25,50,75]`. Release within 3 percentage points snaps. |
| `collapsible / disabled`                                      | `boolean`                                     | Both `false`; collapsed first panel uses value `0`.               |
| `primaryLabel / secondaryLabel / collapseLabel / expandLabel` | `string`                                      | Localizable panel names and controls.                             |

The primary and secondary slots remain mounted when resizing, switching orientation or collapsing. Dragging updates immediately; programmatic changes, collapse and snap use a Jolt spring. Each panel scrolls independently. The controlled model owns persistence.

Web exposes a named separator with current bounds. Use arrows, Shift+arrows, Home/End; Enter toggles collapse when enabled. Pointer cancellation/Escape restores the gesture's original value. Native adds an accessible slider and explicit adjustment buttons alongside direct dragging. Reduced motion changes layout immediately. Two panels are supported; nested panel systems must manage their own minimum usable sizes.

The divider grip stretches along the divider and takes the primary color while it is held. Each keyboard step, adjustment button and snap nudges the grip toward the side the divider moves to, including at the limits. The grip is decorative; the separator's value and focus never move with it.

<<< @/../examples/catalog/shared/demos/ResizablePanelsDemo.vue

## Desktop

On the desktop hosts the divider is dragged with the pointer, or moved with the arrow keys, Home and End while it has the focus, with the same limits, steps and snap points; Enter collapses the first panel when `collapsible` is set. The Mac shows a resize cursor over the divider and Windows keeps the arrow. See [Desktop components](../guide/desktop-components#mresizablepanels).
