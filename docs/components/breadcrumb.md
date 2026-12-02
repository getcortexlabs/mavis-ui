---
title: Breadcrumb
---

# Breadcrumb

::: info Added in alpha.11
Included in Mavis 0.1.0-alpha.11 for Vue + Vite, Nuxt and NativeScript iOS/Android. Keep core and renderers on the same version.
:::

<ComponentPreview component="breadcrumb" :height="1000" />

```vue
<MBreadcrumb :items="path" :maxItems="3" label="Breadcrumb" />
```

| Prop                  | Type                        | Default                     | Description                                                                                |
| --------------------- | --------------------------- | --------------------------- | ------------------------------------------------------------------------------------------ |
| `items`               | `readonly BreadcrumbItem[]` | required                    | Unique key, label and ancestor href; navigate is optional. Last entry is the current page. |
| `maxItems`            | `number`                    | 4                           | At least two. Extra middle ancestors remain reachable through the expansion button.        |
| `label / expandLabel` | `string`                    | Breadcrumb / Show full path | Localizable navigation and expansion labels.                                               |

The last entry is text with current-page semantics. Ancestors are real MLink destinations. Expansion shows the entire path without a second navigation model, and resets when path identities change. Long paths wrap on narrow screens. Separators are decorative.

Events: `error(unknown)`.

## Motion

When the path changes, the crumbs that join it arrive one after another from where the trail ends, the ones that leave shrink away and the rest close in around them. Expanding the collapsed middle brings the hidden ancestors in the same way; the one that receives focus settles immediately, so the focus ring never travels. A thin accent grows under the current page each time it changes. Links, `aria-current` and the accessible path update at once. Reduced motion skips the arrivals and the accent growth. The accent uses the system highlight in forced colors. On NativeScript the trail keeps the layout motion, without the per-crumb arrival, and the current page is underlined without the growing accent.

<<< @/../examples/catalog/shared/demos/BreadcrumbDemo.vue

## Desktop

On the desktop each ancestor is a link button and the current page is text marked by an accent. The collapsed middle is a button that opens the whole path and moves the keyboard to the first link it showed. See [Desktop components](../guide/desktop-components#mbreadcrumb).
