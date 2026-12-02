---
title: NavigationRail
---

# NavigationRail

::: info Added in alpha.11
Included in Mavis 0.1.0-alpha.11 for Vue + Vite, Nuxt and NativeScript iOS/Android. Keep core and renderers on the same version.
:::

<ComponentPreview component="navigation-rail" :height="1000" />

```vue
<MNavigationRail
  v-model:collapsed="collapsed"
  :modelValue="routeKey"
  :groups="groups"
  label="Workspace"
/>
```

| Prop                                 | Type                         | Default              | Description                                                                                     |
| ------------------------------------ | ---------------------------- | -------------------- | ----------------------------------------------------------------------------------------------- |
| `groups`                             | `readonly NavigationGroup[]` | required             | Unique groups with key, label and NavigationItem entries. Item values are unique across groups. |
| `modelValue`                         | `ChoiceValue or null`        | null                 | App-owned current destination; successful routing determines the active item.                   |
| `collapsed / collapsible / disabled` | `boolean`                    | false / true / false | Compact 80 px/DIP or expanded 256 px/DIP presentation.                                          |
| `header / footer`                    | `slots`                      | —                    | Receive { collapsed } for branding and account content.                                         |

Links use the installed Mavis navigation adapter or an item navigate callback. Web retains href and browser link behavior. Current state is controlled by the application rather than optimistic clicks. Compact buttons keep accessible names and badge context. Jolt animates current-item signals and button feedback; the application chooses when to collapse for its layout.

Events: `update:collapsed(boolean)`, `error(unknown)`.

## Motion

The current destination sits on a soft highlight that glides to the next item when the app changes `modelValue`, across groups and in both the expanded and compact rail. The icon of the new destination gives a small bump as it arrives. Collapsing and expanding animate the rail's width; on expand the group headings slide in one after another, and the rail clips its content while it grows, so labels never spill outside its edge. The highlight is decoration: `aria-current`, the accessible names and the badge text change at once. Reduced motion settles the highlight and skips the heading arrivals. In forced colors the highlight becomes an outline.

<<< @/../examples/catalog/shared/demos/NavigationRailDemo.vue

## Desktop

On the desktop the rail is a sidebar of link buttons with its groups and badges, one tab stop that the up and down arrows, Home and End move through. Collapsed, it shows the icons alone and names each destination in a tooltip. See [Desktop components](../guide/desktop-components#mnavigationrail).
