---
title: Popover
---

# Popover

::: info Alpha.10
Available in Mavis alpha.11 for Vue Web and NativeScript. Keep core and renderer versions aligned.
:::

<ComponentPreview component="popover" :height="800" />

```vue
<MPopover v-model:open="open" label="Filters" triggerLabel="Filters">…</MPopover>
```

| Property               | Type                                              | Default        | Description                                               |
| ---------------------- | ------------------------------------------------- | -------------- | --------------------------------------------------------- |
| `open / v-model:open`  | `boolean`                                         | `false`        | App-owned visibility.                                     |
| `label / triggerLabel` | `string`                                          | `required`     | Accessible panel name and visible trigger text.           |
| `placement`            | `bottom-start / bottom-end / top-start / top-end` | `bottom-start` | Preferred anchor alignment; flips and clamps when needed. |
| `width`                | `number`                                          | `280`          | Preferred CSS-pixel/DIP panel width.                      |
| `padding`              | `token / number`                                  | `md`           | Panel spacing.                                            |
| `disabled`             | `boolean`                                         | `false`        | Prevents opening and requests closure.                    |

An anchored surface for filters and small forms. The component owns its trigger, positioning and return focus. The default slot receives `close()`. `update:open` requests visibility changes; `close(reason)` identifies trigger, outside, Escape, Android back, selection or programmatic requests. `opened` runs after presentation. Web follows anchor/viewport size, scroll and RTL; native dismisses on ancestor scrolling. Escape/outside interaction closes the surface; native Android back participates in the installed navigation back claimant. Native requires an `MScreen` ancestor. Panels stay within the safe viewport; use Sheet for a long or full-screen workflow. Popover is nonmodal on Web; native presents a modal accessibility layer over its screen. Web Tab can leave the panel. Open panels are deferred until client mount during SSR. Theme and dependency injections remain those of the declaration.

A built-in trigger keeps its panel open when NativeScript reports the same scroll offset again. Moving the parent scroll view dismisses the panel.

## Motion

The panel grows out of its trigger with the theme's spring: its pivot sits where the trigger meets the panel, so a panel below the trigger unfolds downward and one that flipped above unfolds upward. Closing shrinks it back toward the trigger. Placement measures the panel's layout size, so the entrance never shifts where it lands. A theme without press scale only fades, and reduced motion keeps the fade without the growth.

<<< @/../examples/catalog/shared/demos/PopoverDemo.vue

The optional `anchor` slot replaces the built-in trigger with application-owned content. Control `open` from your application. It keeps that content mounted; Web restores focus to its first focusable descendant when appropriate. Native follows ancestor scrolling for custom anchors, which lets `MTourTarget` reveal a section without dismissing its guide.

## Desktop

MPopover opens inside the window beside its trigger or anchor, the same on the Mac and on Windows, and stays within the window; Escape and a click outside close it, and the keyboard returns to the trigger. See [Desktop components](../guide/desktop-components#mpopover).
