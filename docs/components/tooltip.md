---
title: Tooltip
---

# Tooltip

::: info Added in alpha.11
Included in Mavis 0.1.0-alpha.11 for Vue + Vite, Nuxt and NativeScript iOS/Android. Keep core and renderers on the same version.
:::

<ComponentPreview component="tooltip" :height="1000" />

```vue
<MTooltip triggerLabel="About this metric" text="Active members in the last seven days." />
```

| Prop                  | Type                       | Default      | Description                                                                          |
| --------------------- | -------------------------- | ------------ | ------------------------------------------------------------------------------------ |
| `text / triggerLabel` | `string`                   | required     | Plain help text and an explicit accessible name for its information button.          |
| `icon / variant`      | `IconName / ButtonVariant` | info / ghost | Appearance of the component-owned trigger.                                           |
| `placement`           | `PopoverPlacement`         | top-start    | top-start, top-end, bottom-start or bottom-end; flips and clamps to available space. |
| `delay / disabled`    | `number / boolean`         | 350 / false  | Web hover delay in milliseconds. Focus and touch do not wait.                        |

Web help opens on focus, hover or click, remains hoverable and closes on Escape without moving focus. Content is non-interactive. Native exposes the same help through an explicit labelled trigger and MPopover with system-back dismissal; it does not require long press. This component owns its trigger rather than wrapping an arbitrary control. Keep essential instructions visible in the form instead of relying only on a tooltip.

## Motion

After the hover delay the help pops out of its trigger with a small spring and shrinks back into it when it closes. On Web it leans up to four pixels sideways toward the pointer as it moves across the trigger. The lean stays along the trigger's edge, so the help never slides over the control, and it never takes focus. Touch does not lean, and reduced motion keeps the help still. NativeScript uses Popover's growth from the trigger.

<<< @/../examples/catalog/shared/demos/TooltipDemo.vue

## Desktop

On the Mac and on Windows the help opens after `delay` while the pointer is over the button, at once when the button takes the keyboard or is clicked, and Escape closes it. It never takes the keyboard itself. See [Desktop components](../guide/desktop-components#mtooltip).
