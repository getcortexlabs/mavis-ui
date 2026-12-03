---
title: Timeline
---

# Timeline

::: info Added in alpha.11
Included in Mavis 0.1.0-alpha.11 for Vue + Vite, Nuxt and NativeScript iOS/Android. Keep core and renderers on the same version.
:::

<ComponentPreview component="timeline" :height="1000" />

```vue
<MTimeline
  :items="activity"
  label="Project activity"
><template #default="{ item }"><MText :text="item.description" /></template></MTimeline>
```

| Prop                 | Type                             | Default                    | Description                                                               |
| -------------------- | -------------------------------- | -------------------------- | ------------------------------------------------------------------------- |
| `items`              | `readonly TimelineItem[]`        | required                   | Stable key, title, optional description, formatted time, icon and status. |
| `statusLabels`       | `Record<TimelineStatus, string>` | English labels             | complete, current, upcoming and error; status is readable without color.  |
| `label / emptyLabel` | `string`                         | required / No activity yet | Accessible list name and empty-state copy.                                |
| `default`            | `slot`                           | —                          | Receives { item, index }; content remains mounted as status changes.      |

A chronological list in application order, with themed connectors, state icons and Jolt entry/indicator motion. No autonomous progress or timer is inferred. Time is already formatted by the application; use formatDateTime for locale/timezone-aware timestamps. Keep stable keys when replacing or reordering data. Reduced motion follows the Mavis motion context.

Each entry arrives once, as it scrolls into view, rising a little after the one above it; entries already visible on load arrive in sequence. The connector toward the next entry draws down when it first appears, so a newly added step extends the line toward it. When a step becomes current, a ring ripples out from its icon once. Content keeps its place in the accessibility tree the whole time, and under reduced motion every entry is shown at once.

### Native layout

On iOS and Android the title wraps in the space left by the time label. The catalog shows a workshop title beside the full time range, including the UTC suffix.

**iPhone 17 Pro simulator, iOS 26.2**

<a href="/images/timeline-ios-en.png"><img alt="iPhone 17 Pro simulator, iOS 26.2 · Timeline" src="/images/timeline-ios-en.png" style="width:100%;max-width:320px" /></a>

<video controls playsinline preload="none" aria-label="iPhone 17 Pro simulator, iOS 26.2 · Timeline" src="/media/timeline-ios-en.mp4" style="width:100%;max-width:360px;border-radius:16px"></video>

**Android API 36 emulator**

<a href="/images/timeline-android-en.png"><img alt="Android API 36 emulator · Timeline" src="/images/timeline-android-en.png" style="width:100%;max-width:320px" /></a>

<video controls playsinline preload="none" aria-label="Android API 36 emulator · Timeline" src="/media/timeline-android-en.mp4" style="width:100%;max-width:360px;border-radius:16px"></video>

The native probe activates Approve and continue and returns to the first entry.

<<< @/../examples/catalog/shared/demos/TimelineDemo.vue

On Web, iOS and Android, removing a keyed entry fades its visual copy while the next entries move up. Keep the same keys when updating the text of an existing entry.

## Desktop

The desktop draws each entry with its status mark, the line to the next entry, the time and the status words, with the default slot below. Entries appear at once: the arrival, the drawn line and the ripple of the current entry are not played. See [Desktop components](../guide/desktop-components#mtimeline).

Removing an entry fades it and moves the remaining entries into place.
