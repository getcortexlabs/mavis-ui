---
title: CollapsibleHeader
---

# CollapsibleHeader

::: info Included in RC.12
Available in Mavis 0.1.0-rc.12 for Vue + Vite, Nuxt and NativeScript. Keep the Mavis packages at the same version.
:::

<ComponentPreview component="collapsible-header" :height="1000" />

```vue
<MCollapsibleHeader title="Field notes" :image="cover" :height="540">
  <MColumn padding="lg"><Stories /></MColumn>
</MCollapsibleHeader>
```

| Prop                                        | Type             | Default                       | Contract                                                                      |
| ------------------------------------------- | ---------------- | ----------------------------- | ----------------------------------------------------------------------------- |
| `title / subtitle / image`                  | string           | —                             | Heading, supporting text and optional decorative artwork.                     |
| `height / expandedHeight / collapsedHeight` | number           | 540 / 240 / 64                | Finite region height; expanded must exceed collapsed, which must be positive. |
| `parallax / sectionHeight`                  | number           | 0.35 / 0                      | Parallax fraction 0–1 and pinned section height.                              |
| `back / backLabel / topLabel`               | boolean / string | false / Go back / Back to top | Opt-in back action and translatable controls.                                 |

A retained scroll header with artwork and two title presentations. The content scrolls inside a bounded region; this component does not create a native Page. Use inside MScreen, and avoid giving this region and its parent the same scrolling responsibility. Jolt owns collapse, parallax and cleanup. Slots: default, artwork, leading, actions and section. When using section, set sectionHeight to its measured design height. The back event belongs to the application; the top button returns this region to its beginning.

Pass stable string keys through `itemKeys` and render each row in `#item="{ itemKey, index }"`. Use the component handle’s `preserveAnchor(change)` for prepends. A refresh already preserves the visible row when you update the feed inside `context.commit(change)`. When switching feeds, change `sourceKey` to cancel the outgoing request and reset the scroll position.

Rows added after the first render arrive in sequence while the visible row keeps its place; reduced motion skips the arrival. The Back to top button stays dimmed while the header is expanded and wakes to full strength as it collapses, following the scroll with opacity only.

Reduced motion keeps the structure working: the header, title handoff and pinned section still follow the scroll, because they are where the content is, while the artwork parallax and row arrivals settle. On Web the header follows the effective setting of the region around it, so an app region configured with `configureMavisWebMotion(region, { reducedMotion: 'always' })` settles the parallax even when the system allows motion, and `'never'` keeps it. Every link in the header (collapse, pinned section, Back to top) reads the same scroll source; resizing the header or switching `sourceKey` rebinds them without adding observers. In the demo, the itinerary switch changes `sourceKey`: the outgoing feed returns to the top, its anchor transaction ends, and the new feed binds its header again.

<<< @/../examples/catalog/shared/demos/CollapsibleHeaderDemo.vue

## Desktop

On the desktop hosts the header, the title handoff and the pinned section follow the scroll offset of the content, as on the other hosts, and the artwork parallax settles when the system reduces motion. Back to top and `scrollToTop` move the native scroll view. See [Desktop components](../guide/desktop-components#mcollapsibleheader).
