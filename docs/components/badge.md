---
title: Badge
description: Compact labels, counts and status on NativeScript and Web.
---

# Badge

`MBadge` adds context with text or a number: a category, a status or a count. It conveys information and has no built-in action.

::: info Next alpha
Available in `0.1.0-alpha.4`.
:::

<ComponentPreview component="badge" :height="950" />

## Usage

```vue
<m-badge text="Published" tone="success" />
<m-badge :text="0" tone="accent" accessibilityLabel="0 unread messages" />
<m-badge text="99+" size="sm" accessibilityLabel="More than 99 messages" />
```

## Props

| Prop                  | Type                                                           | Default   | Behavior                                                                                             |
| --------------------- | -------------------------------------------------------------- | --------- | ---------------------------------------------------------------------------------------------------- |
| `text`                | `string \| number`                                             | required  | Content; zero is displayed.                                                                          |
| `tone`                | `neutral \| primary \| accent \| success \| warning \| danger` | `neutral` | Theme colors.                                                                                        |
| `size`                | `sm \| md`                                                     | `md`      | Text and spacing scale.                                                                              |
| `visible`             | `boolean`                                                      | `true`    | `false` plays the exit and only then removes the badge from the layout; `true` pops it back.         |
| `appear`              | `boolean`                                                      | `false`   | Pops in when first presented.                                                                        |
| `pulse`               | `boolean`                                                      | `false`   | A decorative ring that keeps asking for attention. Stops under reduced motion and in the background. |
| `accessibilityLabel`  | `string`                                                       | —         | Describes the count in context when needed.                                                          |
| `accessibilityHidden` | `boolean`                                                      | `false`   | Hides redundant information.                                                                         |
| `id`                  | `string`                                                       | —         | Optional identifier.                                                                                 |

Primary and accent use their soft surfaces; neutral and semantic states use the elevated surface. Visible content should convey meaning without relying on color alone. Height follows text and long labels can wrap. Use a wrapping Row to allow a list of badges to continue on another line.

## State and composition

The app controls the value, translation, limits and formatting. `99+` is an app-selected string, not a component rule. There are no slots, events, close button, keyboard focus or automatic announcements on updates. Supply an app status region when an update needs to be announced.

`accessibilityLabel` can announce “3 unread ideas” while the count shows `3`. Web uses an image role with alternative text for that label; native exposes one named text element. Do not nest an interactive control inside a badge. For overlaid indicators, compose with Box and own the positioning in the app layout.

[Profile](../showcase/profile) uses Badge for the category and form editing state.

## Motion

A changed `text` gives the badge a small bump while the new value is shown at once. Use `visible` instead of `v-if` to let a count pop in and shrink away. `pulse` is decoration only: pair it with a meaningful label or count. On NativeScript a pulsing badge sits inside a box that draws the ring, and attributes such as margins apply to that box.

The pulse uses one repeating Jolt playback. Hiding the badge or enabling reduced motion stops the ring while the count keeps its current value.

When a numeric label changes, the new number rolls in as the badge bumps. The accessible value changes immediately. An ordinary text label keeps the bump.

## Desktop

On the Mac and on Windows the badge keeps its tones, sizes and label. Its entrance and its pulse grow and fade around its centre, as on the other renderers. See [Desktop components](../guide/desktop-components#mbadge).

## Full example

<details>
<summary>View source</summary>

<<< @/../examples/catalog/shared/demos/BadgeDemo.vue

</details>
