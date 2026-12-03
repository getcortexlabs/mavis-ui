---
title: TabBar
---

# TabBar

::: info Alpha.10
Available in Mavis alpha.11 for Vue Web and NativeScript. Keep core and renderer versions aligned.
:::

<ComponentPreview component="tab-bar" :height="800" />

```vue
<MTabBar :modelValue="currentRoute" :items="destinations" label="Main navigation" />
```

| Property     | Type                     | Default    | Description                                                                                                        |
| ------------ | ------------------------ | ---------- | ------------------------------------------------------------------------------------------------------------------ |
| `material`   | `solid / glass`          | theme      | Sets the material for this component. See [Bar and speed dial material](../guide/platform-motion#chrome-material). |
| `items`      | `NavigationItem[]`       | `required` | Stable value, label, href and optional icon, badge, disabled, navigate.                                            |
| `modelValue` | `string / number / null` | `null`     | Current route identity, supplied by the app.                                                                       |
| `label`      | `string`                 | `required` | Navigation region name.                                                                                            |
| `disabled`   | `boolean`                | `false`    | Disables all destinations.                                                                                         |
| `safeArea`   | `boolean`                | `false`    | Opt-in Web bottom viewport inset; native already uses MScreen.                                                     |

Route navigation with real Web links and native actions using the installed navigation service. Derive `modelValue` from the confirmed route; no optimistic selection or `update:modelValue` event bypasses route guards. Modified Web clicks retain normal link behavior. `error` forwards navigation failures. Current links expose `aria-current="page"`; native accessible names include `currentLabel`. Badges are included in action names. Each destination stacks its icon over its label. A soft pill glides to the current destination through a shared layout, the current icon bumps when it becomes current, and badges bump when their count changes. Web keeps the visible text in the order of the action name. Use MTabs for local content panels. The bar participates in normal layout; the host decides its position. A small set of short labels is recommended; there is no overflow menu. Keep native MScreen safe-area ownership and enable the Web inset only when placing the bar against the viewport bottom.

<<< @/../examples/catalog/shared/demos/TabBarDemo.vue

## Desktop

On the desktop each destination is a link button and the bar is one tab stop: the left and right arrows, Home and End move the keyboard among destinations, and the system's activation follows the destination through the application's navigation. `safeArea` is accepted and does nothing, since a window has no inset of its own. See [Desktop components](../guide/desktop-components#mtabbar).
